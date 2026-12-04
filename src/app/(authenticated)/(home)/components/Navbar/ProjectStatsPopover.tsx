import { CircularProgress } from "@components/CircularProgress";
import { DisclosureIconButton } from "@components/DisclosureIconButton";
import { Icon } from "@components/Icon";
import { Modal } from "@components/Modal";
import { Text } from "@components/Text";
import { RenderStats } from "@domains/project/interface";
import { useProjectStats } from "@domains/project/useProjectStats";
import { Project } from "@schemas/project";
import { cn } from "@utils";
import { useMemo, useState } from "react";
import { Button } from "react-aria-components/Button";
import { Disclosure, DisclosurePanel } from "react-aria-components/Disclosure";
import { useTranslation } from "react-i18next";

import {
  formatDate,
  formatDuration,
  formatStatValue,
  StatRow
} from "../StatsSharedComponents";

interface ProjectStatsPopoverProps {
  projectId: Project["id"];
  origin: NonNullable<Project["origin"]>;
}

const PERCENT = 100;

const formatLocalCost = (value: number | undefined, placeholder: string) =>
  typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 4
      })
    : placeholder;

const RenderItem: React.FC<{
  render: RenderStats;
  isLocal: boolean;
}> = ({ render, isLocal }) => {
  const { t } = useTranslation();

  const placeholder = t("status.not_available.label");
  const cost = isLocal
    ? formatLocalCost(render.cost, placeholder)
    : formatStatValue(render.cost, placeholder, " credits");
  return (
    <div className="bg-element-tertiary rounded-lg mb-2 last:mb-0 overflow-hidden">
      <Disclosure>
        {({ isExpanded }) => (
          <>
            <Button
              slot="trigger"
              className="w-full p-3 flex items-center justify-between hover:bg-element-primary-active transition-colors outline-none"
            >
              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    render.success ? "bg-severity-success" : "bg-severity-error"
                  )}
                />
                <Text variant="sm" className="text-glyph-primary font-medium">
                  {render.name || placeholder}
                </Text>
              </div>
              <div className="flex items-center gap-2">
                <Text variant="xs" className="text-glyph-tertiary">
                  {cost}
                </Text>
                <DisclosureIconButton
                  open={isExpanded}
                  color="glyph-tertiary"
                  arrowDirections={{
                    closedDirection: "down",
                    openedDirection: "up"
                  }}
                />
              </div>
            </Button>
            <DisclosurePanel>
              <div className="px-3 pb-3 border-t border-glyph-stroke-2">
                <StatRow
                  label={t("titles.project_stats_frames.label")}
                  value={formatStatValue(
                    render.number_of_frames || undefined,
                    placeholder
                  )}
                />
                <StatRow
                  label={t("titles.project_stats_resolution.label")}
                  value={render.resolution || placeholder}
                />
                <StatRow
                  label={t("titles.project_stats_fps.label")}
                  value={formatStatValue(render.fps || undefined, placeholder)}
                />
                <StatRow
                  label={t("titles.project_stats_model.label")}
                  value={render.model || placeholder}
                />
                <StatRow
                  label={t("titles.project_stats_render_time.label")}
                  value={
                    isLocal
                      ? formatStatValue(
                          render.render_time_in_seconds || undefined,
                          placeholder,
                          " s"
                        )
                      : formatStatValue(
                          render.render_time_in_minutes,
                          placeholder
                        )
                  }
                />
                <StatRow
                  label={t("titles.project_stats_cost.label")}
                  value={cost}
                />
              </div>
            </DisclosurePanel>
          </>
        )}
      </Disclosure>
    </div>
  );
};

export const ProjectStatsPopover: React.FC<ProjectStatsPopoverProps> = ({
  projectId,
  origin
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const {
    data: stats,
    isLoading,
    isError
  } = useProjectStats(projectId, {
    origin,
    enabled: isOpen
  });

  const total = stats?.total;
  const placeholder = t("status.not_available.label");

  const renders = useMemo(() => {
    if (!stats) return [];
    return Object.entries(stats)
      .filter(([key]) => key !== "total")
      .map(([id, render]) => ({ id, ...(render as RenderStats) }))
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [stats]);

  const isLocal = origin === "local";
  // Desktop returns per-render script timings alongside its image-job totals.
  const count =
    isLocal && renders.length ? renders.length : total?.total_amount_of_renders;
  const successCount =
    isLocal && renders.length
      ? renders.filter((render) => render.success).length
      : total?.total_amount_of_successful_renders;
  const successRate =
    isLocal && count
      ? ((successCount ?? 0) * PERCENT) / count
      : total?.success_rate;
  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-center ml-1 text-glyph-tertiary hover:text-glyph-secondary"
        aria-label={t("titles.project_stats.label")}
      >
        <Icon iconSet="16" iconName="info" />
      </button>
      <Modal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title={t("titles.project_stats.label")}
        width="sm"
      >
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <CircularProgress size="md" color="glyph-secondary" />
          </div>
        ) : isError ? (
          <div className="py-8 text-center" role="alert">
            <Text variant="sm" color="glyph-secondary">
              {t("notifications.project_stats_failed.description")}
            </Text>
          </div>
        ) : count || renders.length ? (
          <div className="flex flex-col max-h-[60vh] overflow-y-auto scrollbar-custom">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-element-tertiary rounded-lg p-4">
                <Text variant="xs" className="text-glyph-tertiary mb-1">
                  {t("titles.project_stats_total_renders.label")}
                </Text>
                <Text variant="xl" className="text-glyph-primary font-semibold">
                  {formatStatValue(count, placeholder)}
                </Text>
              </div>
              <div className="bg-element-tertiary rounded-lg p-4">
                <Text variant="xs" className="text-glyph-tertiary mb-1">
                  {t("titles.project_stats_success_rate.label")}
                </Text>
                <Text variant="xl" className="text-glyph-primary font-semibold">
                  {formatStatValue(successRate, placeholder, "%")}
                </Text>
              </div>
            </div>

            {isLocal && (
              <div className="bg-element-tertiary rounded-lg p-4 mb-4">
                <StatRow
                  label={t("titles.project_stats_successful_renders.label")}
                  value={formatStatValue(successCount, placeholder)}
                />
                <StatRow
                  label={t("titles.project_stats_total_frames.label")}
                  value={formatStatValue(
                    total?.total_frames_rendered || undefined,
                    placeholder
                  )}
                />
                <StatRow
                  label={t("titles.project_stats_total_cost.label")}
                  value={formatLocalCost(total?.total_cost, placeholder)}
                />
                <StatRow
                  label={t("titles.project_stats_total_time.label")}
                  value={formatStatValue(
                    renders.reduce(
                      (seconds, render) =>
                        seconds + (render.render_time_in_seconds || 0),
                      0
                    ) || undefined,
                    placeholder,
                    " s"
                  )}
                />
              </div>
            )}
            {!isLocal && total && (
              <>
                <div className="bg-element-tertiary rounded-lg p-4 mb-4">
                  <Text
                    variant="sm"
                    className="text-glyph-primary font-medium mb-2"
                  >
                    {t("titles.project_stats_render_details.label")}
                  </Text>
                  <StatRow
                    label={t("titles.project_stats_successful_renders.label")}
                    value={formatStatValue(
                      total.total_amount_of_successful_renders,
                      placeholder
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_total_frames.label")}
                    value={formatStatValue(
                      total.total_frames_rendered,
                      placeholder
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_total_cost.label")}
                    value={formatStatValue(
                      total.total_cost,
                      placeholder,
                      " credits"
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_avg_cost_per_frame.label")}
                    value={formatStatValue(
                      total.average_cost_per_frame,
                      placeholder,
                      " credits"
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_avg_cost_per_second.label")}
                    value={formatStatValue(
                      total.average_cost_per_second,
                      placeholder,
                      " credits"
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_total_time.label")}
                    value={formatStatValue(
                      total.total_time_rendered,
                      placeholder
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_avg_time_per_frame.label")}
                    value={formatStatValue(
                      total.average_render_time_per_frame,
                      placeholder
                    )}
                  />
                  <StatRow
                    label={t("titles.project_stats_earliest_render.label")}
                    value={
                      total.earliest_render_date
                        ? formatDate(total.earliest_render_date)
                        : placeholder
                    }
                  />
                  <StatRow
                    label={t("titles.project_stats_latest_render.label")}
                    value={
                      total.latest_render_date
                        ? formatDate(total.latest_render_date)
                        : placeholder
                    }
                  />
                </div>

                <div className="bg-element-tertiary rounded-lg p-4 mb-4">
                  <Text
                    variant="sm"
                    className="text-glyph-primary font-medium mb-2"
                  >
                    {t("titles.project_stats_model_info.label")}
                  </Text>
                  <StatRow
                    label={t("titles.project_stats_most_used_model.label")}
                    value={total.most_used_model || placeholder}
                  />
                  <StatRow
                    label={t("titles.project_stats_models_used.label")}
                    value={
                      total.models_used?.length
                        ? total.models_used.join(", ")
                        : placeholder
                    }
                  />
                  <StatRow
                    label={t("titles.project_stats_queue_wait_time.label")}
                    value={
                      total.total_queue_wait_time_in_minutes
                        ? formatDuration(total.total_queue_wait_time_in_minutes)
                        : placeholder
                    }
                  />
                </div>
              </>
            )}
            {renders.length > 0 && (
              <div>
                <Text
                  variant="sm"
                  className="text-glyph-primary font-medium mb-2"
                >
                  {t("titles.project_stats_individual_renders.label")}
                </Text>
                {renders.map((render) => (
                  <RenderItem
                    key={render.id}
                    render={render}
                    isLocal={isLocal}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <Text variant="sm" className="text-glyph-tertiary">
              {t("notifications.no_stats_available.description")}
            </Text>
          </div>
        )}
      </Modal>
    </>
  );
};

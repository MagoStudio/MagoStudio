import { MainButton } from "@components/MainButton";
import { Modal } from "@components/Modal";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

export const BrowserSignInDialog = ({ onCancel }: { onCancel: () => void }) => {
  const { t } = useTranslation();

  return (
    <Modal
      open
      onClose={onCancel}
      preventOutsideClick
      showCloseButton={false}
      width="sm"
      title={t("signInGate.browserSignInTitle")}
    >
      <div className="flex flex-col gap-5">
        <Text variant="sm" color="glyph-secondary">
          {t("signInGate.browserSignInDescription")}
        </Text>
        <MainButton fullWidth colorScheme="secondary" onPress={onCancel}>
          {t("signInGate.browserSignInCancel")}
        </MainButton>
      </div>
    </Modal>
  );
};

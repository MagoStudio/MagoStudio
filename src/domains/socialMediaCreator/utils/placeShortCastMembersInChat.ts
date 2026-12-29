import type { SheetGroup } from "@schemas/scriptProject";
import type { ShortCastMember, ShortChatMessage } from "@schemas/short";

import {
  pickShortCastMemberPictureState,
  ShortCastMemberPictureState
} from "./pickShortCastMemberPictureState";

export type ShortCastMemberInChat = {
  castMember: ShortCastMember;
  afterDisplayedMessageCount: number;
  castMemberPictureState: ShortCastMemberPictureState;
};

type ChatMessageWithCards = Pick<ShortChatMessage, "created_at" | "cards">;

const parseTimestampMs = (timestamp: string | null | undefined) => {
  const timestampMs = Date.parse(timestamp ?? "");
  return Number.isNaN(timestampMs) ? null : timestampMs;
};

const listPictureCreatedAtTimesMs = (sheetGroup: SheetGroup | undefined) =>
  (sheetGroup?.images ?? []).flatMap(
    (image) => parseTimestampMs(image.created_at) ?? []
  );

const findFirstPictureCreatedAtMs = (sheetGroup: SheetGroup | undefined) => {
  const pictureCreatedAtTimesMs = listPictureCreatedAtTimesMs(sheetGroup);
  return pictureCreatedAtTimesMs.length > 0
    ? Math.min(...pictureCreatedAtTimesMs)
    : Number.POSITIVE_INFINITY;
};

const listChatMessagesBefore = (
  chatMessages: ChatMessageWithCards[],
  timeMs: number
) =>
  chatMessages.filter((chatMessage) => {
    const chatMessageCreatedAtMs = parseTimestampMs(chatMessage.created_at);
    return chatMessageCreatedAtMs !== null && chatMessageCreatedAtMs <= timeMs;
  });

const isPictureShownInChangeCard = ({
  chatMessagesBeforePicture,
  token
}: {
  chatMessagesBeforePicture: ChatMessageWithCards[];
  token: string;
}) => {
  const listChangeCards = (chatMessage: ChatMessageWithCards) =>
    (chatMessage.cards ?? []).filter((card) => card.change !== "show");
  const latestMessageThatRedrawsPicture = chatMessagesBeforePicture.findLast(
    (chatMessage) =>
      listChangeCards(chatMessage).some(
        (card) => card.type === "script" || card.token === token
      )
  );
  return (
    latestMessageThatRedrawsPicture !== undefined &&
    listChangeCards(latestMessageThatRedrawsPicture).some(
      (card) => card.type === "asset" && card.token === token
    )
  );
};

export const placeShortCastMembersInChat = ({
  shortCast,
  sheetGroups,
  chatMessages,
  afterIdeaDisplayedMessageCount,
  displayedMessageCountAtChatEnd,
  isShortRunInProgress
}: {
  shortCast: ShortCastMember[];
  sheetGroups: SheetGroup[];
  chatMessages: ChatMessageWithCards[];
  afterIdeaDisplayedMessageCount: number;
  displayedMessageCountAtChatEnd: number;
  isShortRunInProgress: boolean;
}): ShortCastMemberInChat[] => {
  const allPictureCreatedAtTimesMs = shortCast.flatMap((castMember) =>
    listPictureCreatedAtTimesMs(
      sheetGroups.find((sheetGroup) => sheetGroup.token === castMember.token)
    )
  );
  const chatMessageCountBeforeFirstCast =
    allPictureCreatedAtTimesMs.length > 0
      ? listChatMessagesBefore(
          chatMessages,
          Math.min(...allPictureCreatedAtTimesMs)
        ).length
      : 0;

  const findSheetGroup = (castMember: ShortCastMember) =>
    sheetGroups.find((sheetGroup) => sheetGroup.token === castMember.token);
  const shortCastInCreationOrder = shortCast.toSorted(
    (first, second) =>
      findFirstPictureCreatedAtMs(findSheetGroup(first)) -
      findFirstPictureCreatedAtMs(findSheetGroup(second))
  );

  return shortCastInCreationOrder.map((castMember) => {
    const pictureCreatedAtTimesMs = listPictureCreatedAtTimesMs(
      sheetGroups.find((sheetGroup) => sheetGroup.token === castMember.token)
    );
    const hasDatedPicture = pictureCreatedAtTimesMs.length > 0;
    const isCastMemberWithoutAnyPictureYet =
      !hasDatedPicture && castMember.url === null;
    const chatMessagesBeforeNewestPicture = hasDatedPicture
      ? listChatMessagesBefore(
          chatMessages,
          Math.max(...pictureCreatedAtTimesMs)
        )
      : [];
    const isNewestPictureShownInChangeCard = isPictureShownInChangeCard({
      chatMessagesBeforePicture: isCastMemberWithoutAnyPictureYet
        ? chatMessages
        : chatMessagesBeforeNewestPicture,
      token: castMember.token
    });
    if (isNewestPictureShownInChangeCard)
      return {
        castMember,
        afterDisplayedMessageCount:
          afterIdeaDisplayedMessageCount + chatMessageCountBeforeFirstCast,
        castMemberPictureState: pickShortCastMemberPictureState({
          castMember,
          isPictureFromFirstCast: true,
          isShortRunInProgress
        })
      };
    return {
      castMember,
      afterDisplayedMessageCount: isCastMemberWithoutAnyPictureYet
        ? displayedMessageCountAtChatEnd
        : afterIdeaDisplayedMessageCount +
          chatMessagesBeforeNewestPicture.length,
      castMemberPictureState: pickShortCastMemberPictureState({
        castMember,
        isPictureFromFirstCast: chatMessagesBeforeNewestPicture.length === 0,
        isShortRunInProgress
      })
    };
  });
};

const { findByProps, findByStoreName } = vendetta.metro;
const { before } = vendetta.patcher;
const { ReactNative } = vendetta.metro.common;

const MessageActions = findByProps("deleteMessage", "sendMessage");
const MessageStore = findByStoreName("MessageStore");
const UserStore = findByStoreName("UserStore");

const { DCDChatManager } = ReactNative.NativeModules;

let lastTapTime = 0;
let lastTapMessageId = null;
const DOUBLE_TAP_DELAY = 300;

let unpatch;

// Vendetta/Endcord expects the plugin object to be returned directly when unbundled
({
  onLoad: () => {
    if (!DCDChatManager) return;

    unpatch = before("onTapMessage", DCDChatManager, (args) => {
      const event = args[0]?.nativeEvent ?? args[0];
      const messageId = event?.messageId;
      const channelId = event?.channelId;

      if (!messageId || !channelId) return;

      const now = Date.now();
      const isDoubleTap =
        lastTapMessageId === messageId && now - lastTapTime < DOUBLE_TAP_DELAY;

      lastTapTime = now;
      lastTapMessageId = messageId;

      if (isDoubleTap) {
        const message = MessageStore.getMessage(channelId, messageId);
        const currentUser = UserStore.getCurrentUser();

        if (message && currentUser && message.author?.id === currentUser.id) {
          MessageActions.deleteMessage(channelId, messageId);
          lastTapMessageId = null;
          lastTapTime = 0;
        }
      }
    });
  },

  onUnload: () => {
    if (unpatch) unpatch();
  }
});

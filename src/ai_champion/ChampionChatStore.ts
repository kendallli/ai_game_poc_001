export interface ChatMessage {
  speaker: "player" | "champion";
  text: string;
  tick: number;
}

export class ChampionChatStore {
  private chats = new Map<string, ChatMessage[]>();

  /**
   * Generate a unique key for champion-player chat pair
   */
  private getChatKey(championUnitId: string, playerId: string): string {
    return `${championUnitId}:${playerId}`;
  }

  addMessage(championUnitId: string, playerId: string, msg: ChatMessage): void {
    const key = this.getChatKey(championUnitId, playerId);
    if (!this.chats.has(key)) {
      this.chats.set(key, []);
    }
    this.chats.get(key)!.push(msg);
  }

  getRecentMessages(championUnitId: string, playerId: string, maxCount: number): ChatMessage[] {
    const key = this.getChatKey(championUnitId, playerId);
    const messages = this.chats.get(key) || [];

    // Return most recent messages
    return messages.slice(-maxCount);
  }

  clear(championUnitId: string, playerId: string): void {
    const key = this.getChatKey(championUnitId, playerId);
    this.chats.delete(key);
  }

  clearAll(): void {
    this.chats.clear();
  }
}

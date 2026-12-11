// The Edge Function has no WebSocket server. The chat uses plain requests instead.
export class WebSocket {
  static OPEN = 1;
  readyState = 3;
  send(_data: unknown) {}
  close(_code?: number, _reason?: string) {}
  on(_event: string, _handler: unknown) {}
}
export class WebSocketServer {
  constructor(_options?: unknown) {}
  handleUpgrade() {}
  emit() {}
  on(_event: string, _handler: unknown) {}
}

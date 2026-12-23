import Peer, { DataConnection } from 'peerjs';

export interface Member { id: string; name: string; skin: string; crown: boolean; host?: boolean; forge?: { core?: string; node?: string; trail?: string }; prismatic?: boolean }
export type PartyRole = 'none' | 'host' | 'client';
type Handler = (from: string, m: any) => void;

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const MAX_PARTY = 4;

/** Peer-to-peer party over WebRTC via PeerJS' free public broker. No paid server. */
class Party {
  peer: Peer | null = null;
  role: PartyRole = 'none';
  code = '';
  me: Member = { id: 'me', name: 'Spider', skin: 'void', crown: false };
  members: Member[] = [];
  conns = new Map<string, DataConnection>();
  hostConn: DataConnection | null = null;
  status = '';
  error = '';
  subs = new Set<() => void>();
  handlers = new Set<Handler>();

  get active() { return this.role !== 'none'; }
  get display() { return this.code ? `VOID-${this.code}` : ''; }
  notify() { this.subs.forEach((f) => f()); }
  subscribe(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }

  private dispatch(from: string, m: any) { this.handlers.forEach((h) => h(from, m)); }

  async host(me: Member): Promise<string> {
    this.leave();
    this.role = 'host'; this.me = { ...me, host: true, id: 'host' }; this.members = [this.me]; this.status = 'Opening room…'; this.error = ''; this.notify();
    for (let tries = 0; tries < 5; tries++) {
      const code = genCode();
      try {
        await new Promise<void>((resolve, reject) => {
          const peer = new Peer('voidweaver-' + code);
          const to = window.setTimeout(() => { peer.destroy(); reject(new Error('timeout')); }, 9000);
          peer.on('open', () => { window.clearTimeout(to); this.peer = peer; this.code = code; resolve(); });
          peer.on('error', (e: any) => { window.clearTimeout(to); reject(e); });
        });
        this.peer!.on('connection', (conn) => this.onIncoming(conn));
        this.peer!.on('error', () => { /* keep room alive on transient errors */ });
        this.status = 'Room open — share the code.'; this.notify();
        return this.code;
      } catch (e: any) {
        if (e?.type !== 'unavailable-id' && e?.message !== 'timeout') { this.error = 'Could not reach the PeerJS broker: ' + (e?.type || e?.message || 'unknown'); break; }
      }
    }
    this.role = 'none'; if (!this.error) this.error = 'Could not open a room. Try again.'; this.notify();
    throw new Error(this.error);
  }

  private onIncoming(conn: DataConnection) {
    conn.on('open', () => {
      if (this.members.length >= MAX_PARTY) { conn.send({ t: 'full' }); window.setTimeout(() => conn.close(), 300); return; }
      this.conns.set(conn.peer, conn);
    });
    conn.on('data', (raw: any) => {
      const m = raw as any;
      if (m?.t === 'hello') {
        if (this.members.length >= MAX_PARTY && !this.members.find((x) => x.id === conn.peer)) return;
        this.members = this.members.filter((x) => x.id !== conn.peer).concat([{ id: conn.peer, name: String(m.name || 'Spider').slice(0, 20), skin: m.skin || 'void', crown: !!m.crown, forge: m.forge, prismatic: !!m.prismatic }]);
        this.broadcastLobby();
      } else this.dispatch(conn.peer, m);
    });
    const drop = () => {
      if (!this.conns.has(conn.peer)) return;
      this.conns.delete(conn.peer);
      this.members = this.members.filter((x) => x.id !== conn.peer);
      this.broadcastLobby(); this.dispatch(conn.peer, { t: 'left' });
    };
    conn.on('close', drop); conn.on('error', drop);
  }

  broadcastLobby() { this.broadcast({ t: 'lobby', members: this.members }); this.notify(); }

  async join(rawCode: string, me: Member): Promise<void> {
    this.leave();
    const code = rawCode.toUpperCase().replace(/^VOID-?/, '').replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (code.length !== 5) { this.error = 'Enter the 5-character room code.'; this.notify(); throw new Error(this.error); }
    this.role = 'client'; this.me = { ...me, id: 'me' }; this.code = code; this.status = 'Connecting…'; this.error = ''; this.notify();
    try {
      await new Promise<void>((resolve, reject) => {
        const peer = new Peer();
        this.peer = peer;
        const to = window.setTimeout(() => reject(new Error('Connection timed out — check the code.')), 12000);
        peer.on('error', (e: any) => { window.clearTimeout(to); reject(new Error(e?.type === 'peer-unavailable' ? 'No room with that code.' : 'Broker error: ' + (e?.type || 'unknown'))); });
        peer.on('open', () => {
          const conn = peer.connect('voidweaver-' + code, { reliable: true, serialization: 'json' });
          conn.on('open', () => {
            window.clearTimeout(to); this.hostConn = conn;
            conn.send({ t: 'hello', name: me.name, skin: me.skin, crown: me.crown, forge: me.forge, prismatic: me.prismatic });
            resolve();
          });
          conn.on('data', (m: any) => {
            if (m?.t === 'lobby') { this.members = m.members; this.notify(); }
            if (m?.t === 'full') { this.error = 'That party is full (4 max).'; this.notify(); }
            this.dispatch('host', m);
          });
          const gone = () => { if (this.role === 'client') { this.error = 'Disconnected from the host.'; this.dispatch('host', { t: 'hostLeft' }); this.leave(); this.error = 'Disconnected from the host.'; this.notify(); } };
          conn.on('close', gone); conn.on('error', gone);
        });
      });
      this.status = 'Connected — waiting for the host to start.'; this.notify();
    } catch (e: any) {
      this.error = e?.message || 'Could not join.'; const er = this.error; this.leave(); this.error = er; this.notify(); throw e;
    }
  }

  broadcast(m: any) { this.conns.forEach((c) => { if (c.open) c.send(m); }); }
  sendTo(id: string, m: any) { const c = this.conns.get(id); if (c?.open) c.send(m); }
  sendHost(m: any) { if (this.hostConn?.open) this.hostConn.send(m); }

  leave() {
    try { this.conns.forEach((c) => c.close()); this.hostConn?.close(); this.peer?.destroy(); } catch { /* ignore */ }
    this.conns.clear(); this.hostConn = null; this.peer = null; this.role = 'none'; this.members = []; this.code = ''; this.status = ''; this.error = '';
    this.notify();
  }
}

export const party = new Party();

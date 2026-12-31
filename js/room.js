/* 접속 서버(Supabase Realtime)와 주고받는 곳.
   서버에는 아무것도 저장하지 않고, 지금 들어와 있는 사람끼리 별명과 움직임만 전달한다.
   주소와 키는 settings.js의 SERVER에 적는다. 비어 있으면 혼자 있는 마을로 열린다 */
const openRoom = ({ onJoin, onLeave, onState, onOnline }) => {
  const me = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const client = new Realtime.RealtimeClient(SERVER.url.replace(/^http/, 'ws') + '/realtime/v1', {
    params: { apikey: SERVER.key },
    vsn: '1.0.0',
  });
  const channel = client.channel(SERVER.room, {
    config: { broadcast: { self: false }, presence: { key: me } },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const here = Object.keys(channel.presenceState()).filter(id => id !== me);
      onOnline(here);
    })
    .on('presence', { event: 'join' }, ({ key }) => key !== me && onJoin(key))
    .on('presence', { event: 'leave' }, ({ key }) => key !== me && onLeave(key))
    .on('broadcast', { event: 'state' }, ({ payload }) => {
      if (payload && typeof payload.id === 'string' && payload.id !== me) onState(payload.id, payload);
    })
    .subscribe(status => {
      if (status === 'SUBSCRIBED') channel.track({ in: 1 });
    });
  addEventListener('pagehide', () => client.disconnect());

  return {
    get online() {
      return channel.state === 'joined';
    },
    send: state => channel.send({ type: 'broadcast', event: 'state', payload: { id: me, ...state } }),
  };
};

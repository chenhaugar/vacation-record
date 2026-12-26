async function lookupFlight(request, env) {
  const key = env.AVIATIONSTACK_ACCESS_KEY;
  if (!key) return Response.json({ error: '自動查詢還沒設定好，先記下航班號也可以。' }, { status: 503 });

  const url = new URL(request.url);
  const number = (url.searchParams.get('number') || '').toUpperCase().replace(/\s+/g, '');
  const date = url.searchParams.get('date') || '';
  if (!/^[A-Z0-9]{2,3}\d{1,4}$/.test(number)) {
    return Response.json({ error: '請輸入有效航班號，例如 BR198 或 JL802。' }, { status: 400 });
  }

  const api = new URL('https://api.aviationstack.com/v1/flights');
  api.searchParams.set('access_key', key);
  api.searchParams.set('flight_iata', number);
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) api.searchParams.set('flight_date', date);

  try {
    const response = await fetch(api, { headers: { Accept: 'application/json' } });
    const payload = await response.json();
    if (!response.ok || payload.error) {
      const code = payload.error?.code || '';
      if (response.status === 403 || code === 'function_access_restricted') {
        return Response.json({ error: '這個航班日期可能需要歷史航班方案。你可以先把路線填成 TPE → NRT 這種格式，照樣能畫到地球上。' }, { status: 422 });
      }
      if (code.includes('usage_limit')) {
        return Response.json({ error: 'Aviationstack 本月查詢次數已用完；可以先手動填路線。' }, { status: 429 });
      }
      if (code.includes('access_key') || code.includes('api_key')) {
        return Response.json({ error: 'Aviationstack API key 無法使用，請確認 Cloudflare 的加密變數設定。' }, { status: 503 });
      }
      return Response.json({ error: payload.error?.message || '航班資料服務暫時無法回應。' }, { status: 502 });
    }
    const flight = payload.data?.[0];
    if (!flight) return Response.json({ error: '目前找不到這個航班。請確認航班號和出發日期。' }, { status: 404 });

    const departure = flight.departure || {};
    const arrival = flight.arrival || {};
    const live = flight.live || null;
    return Response.json({
      flightNumber: flight.flight?.iata || number,
      airline: flight.airline?.name || '',
      status: flight.flight_status || '',
      departure: { name: departure.airport || '', iata: departure.iata || '', icao: departure.icao || '', scheduled: departure.scheduled || '' },
      arrival: { name: arrival.airport || '', iata: arrival.iata || '', icao: arrival.icao || '', scheduled: arrival.scheduled || '' },
      position: live && Number.isFinite(live.latitude) && Number.isFinite(live.longitude)
        ? { latitude: live.latitude, longitude: live.longitude, altitude: live.altitude, direction: live.direction, updated: live.updated }
        : null,
    }, { headers: { 'Cache-Control': 'private, max-age=300' } });
  } catch {
    return Response.json({ error: '連線失敗，請稍後再試。' }, { status: 502 });
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/flight') {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      return lookupFlight(request, env);
    }
    if (pathname.startsWith('/api/')) return Response.json({ error: '找不到這個功能。' }, { status: 404 });
    return env.ASSETS.fetch(request);
  },
};

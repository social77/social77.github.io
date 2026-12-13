(() => {
  const root = new URL('.', document.currentScript.src);
  const cache = new Map();
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date()).slice(0, 7);

  async function get(path) {
    const response = await fetch(new URL(path, root), {cache: 'no-store'});
    if (!response.ok) throw Error('Cannot load ' + path + '. Check your connection and retry.');
    return response;
  }
  async function manifest() {
    const data = await (await get('manifest.json')).json();
    if (data.version !== 5) throw Error('Unexpected calendar version.');
    return data;
  }
  async function fetchMonth(entry) {
    if (!/^content\/\d{4}\/[a-z]+\/data\.js$/.test(entry.path)) throw Error('Invalid month path.');
    const raw = (await (await get(entry.path + '?v=' + entry.version)).text()).trim();
    const prefix = 'window.CALENDAR_MONTH = ';
    if (!raw.startsWith(prefix) || !raw.endsWith(';')) throw Error('Invalid month data.');
    const data = JSON.parse(raw.slice(prefix.length, -1));
    const folder = entry.path.slice(0, -7);
    for (const post of data.posts) {
      post.images = post.images.map(name => {
        if (!/^images\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(name)) throw Error('Invalid image path.');
        return folder + name;
      });
    }
    return data;
  }
  function load(index, key) {
    const entry = index.months.find(row => row.month === key);
    if (!entry) return Promise.resolve({posts: [], notes: {}});
    const id = key + entry.version;
    if (!cache.has(id)) cache.set(id, fetchMonth(entry).catch(error => {
      cache.delete(id);
      throw error;
    }));
    return cache.get(id);
  }
  // The hotel order in config.js sets the display priority within each day.
  const rank = new Map(window.PLAN.hotels.map((hotel, i) => [hotel.id, i]));
  function comparePosts(a, b) {
    return a.date.localeCompare(b.date)
      || (rank.get(a.hotel) ?? rank.size) - (rank.get(b.hotel) ?? rank.size)
      || a.time.localeCompare(b.time)
      || a.title.localeCompare(b.title);
  }
  window.Archive = {today, manifest, load, comparePosts};
})();

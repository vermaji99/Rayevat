(()=> {
  const h = React.createElement;
  const useState = React.useState;
  const useEffect = React.useEffect;
  const API = (path) => (window.API_BASE || '') + '/api' + path;

  function useHashRoute() {
    const [route, setRoute] = useState(location.hash || '#/dashboard');
    useEffect(() => {
      const onHash = () => setRoute(location.hash || '#/dashboard');
      window.addEventListener('hashchange', onHash);
      return () => window.removeEventListener('hashchange', onHash);
    }, []);
    return route;
  }

  function useTheme() {
    useEffect(() => {
      const stored = localStorage.getItem('theme') || 'light';
      document.body.setAttribute('data-theme', stored);
      const btn = document.getElementById('themeToggle');
      const menuBtn = document.getElementById('menuToggle');
      const links = document.getElementById('navLinks');
      if (btn) {
        btn.addEventListener('click', () => {
          const cur = document.body.getAttribute('data-theme') || 'light';
          const next = cur === 'light' ? 'dark' : 'light';
          document.body.setAttribute('data-theme', next);
          localStorage.setItem('theme', next);
        });
      }
      if (menuBtn && links) {
        const toggle = () => links.classList.toggle('open');
        menuBtn.addEventListener('click', toggle);
        // Close menu on navigation
        window.addEventListener('hashchange', () => links.classList.remove('open'));
      }
    }, []);
  }

  function JSONBlock({ data }) {
    return h('pre', { className: 'json' }, JSON.stringify(data, null, 2));
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = line.length ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth) {
        if (line) lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function downloadJSONImage(title, data) {
    const width = 1000;
    const padding = 40;
    const contentWidth = width - padding * 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = '16px Inter, Arial';
    const jsonText = JSON.stringify(data, null, 2);
    const rawLines = jsonText.split('\n');
    const linesWrapped = [];
    for (const ln of rawLines) {
      const wrapped = wrapLines(ctx, ln, contentWidth);
      for (const w of wrapped) linesWrapped.push(w);
      if (wrapped.length === 0) linesWrapped.push('');
      if (linesWrapped.length > 140) break;
    }
    if (linesWrapped.length > 140) {
      linesWrapped.splice(140);
      linesWrapped.push('...');
    }
    const headerHeight = 80;
    const lineHeight = 22;
    const contentHeight = linesWrapped.length * lineHeight + 20;
    const height = headerHeight + contentHeight + padding;
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#0e5e2f';
    ctx.fillRect(0, 0, width, headerHeight);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Inter, Arial';
    ctx.fillText(title, padding, 48);
    ctx.fillStyle = '#111827';
    ctx.font = '16px Inter, Arial';
    let y = headerHeight + padding - 20;
    for (const ln of linesWrapped) {
      y += lineHeight;
      ctx.fillText(ln, padding, y);
    }
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function Card({ title, children, footer }) {
    return h('div', { className: 'card' }, [
      h('h3', { key: 't' }, title),
      h('div', { key: 'b' }, children),
      footer ? h('div', { key: 'f', style: { marginTop: 12 } }, footer) : null
    ]);
  }

  function Dashboard() {
    const cards = [
      { href: '#/module1', title: 'Category & Tags', desc: 'Automate product classification and SEO tags.' },
      { href: '#/module2', title: 'B2B Proposals', desc: 'Generate sustainable proposals within budget.' },
      { href: '#/module3', title: 'Impact Reports', desc: 'Estimate plastic and carbon savings.' },
      { href: '#/module4', title: 'WhatsApp Support', desc: 'Assist customers and escalate critical cases.' },
      { href: '#/logs', title: 'AI Logs', desc: 'Inspect prompts and JSON responses.' }
    ];
    return h(Card, { title: 'Modules' },
      h('div', { className: 'grid' },
        cards.map((c) =>
          h('a', { key: c.href, href: c.href, className: 'card', style: { textDecoration: 'none', color: 'inherit' } },
            [
              h('h3', { key: 't' }, c.title),
              h('p', { key: 'd' }, c.desc)
            ])
        )
      )
    );
  }

  function Module1() {
    const [name, setName] = useState('');
    const [desc, setDesc] = useState('');
    const [price, setPrice] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const submit = async () => {
      setLoading(true); setError(''); setResult(null);
      try {
        const res = await fetch(API('/category-tag'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, description: desc, price: Number(price) })
        });
        if (!res.ok) throw new Error('Request failed');
        const data = await res.json();
        setResult(data);
      } catch (e) {
        setError(String(e));
      } finally { setLoading(false); }
    };
    return h(Card, { title: 'AI Auto-Category & Tag Generator' }, [
      h('div', { key: 'f' }, [
        h('label', { key: 'l1' }, 'Product Name'),
        h('input', { key: 'i1', value: name, onChange: (e) => setName(e.target.value), placeholder: 'e.g., Bamboo Toothbrush' }),
        h('label', { key: 'l2' }, 'Description'),
        h('textarea', { key: 'i2', value: desc, onChange: (e) => setDesc(e.target.value), rows: 3, placeholder: 'Describe materials and features' }),
        h('label', { key: 'l3' }, 'Price (₹)'),
        h('input', { key: 'i3', type: 'number', value: price, onChange: (e) => setPrice(e.target.value) }),
        h('div', { key: 'btn', className: 'row', style: { marginTop: 12 } }, [
          h('button', { className: 'btn', onClick: submit, disabled: loading }, loading ? 'Generating...' : 'Generate'),
          error ? h('span', { className: 'error' }, error) : null
        ])
      ]),
      result ? h('div', { key: 'r', style: { marginTop: 12 } }, [
        h('div', { className: 'row' }, [
          h('div', { className: 'stat' }, `Primary: ${result.primary_category}`),
          h('div', { className: 'stat' }, `Sub: ${result.sub_category || '-'}`),
          h('div', { className: 'stat' }, `Confidence: ${result.confidence_score}`)
        ]),
        h('div', { className: 'row' }, [
          h('button', { className: 'btn secondary', onClick: () => downloadJSONImage('Category & Tags Result', result) }, 'Download Image')
        ]),
        h(JSONBlock, { data: result })
      ]) : null
    ]);
  }

  function Module2() {
    const [budget, setBudget] = useState(1000);
    const [categories, setCategories] = useState('home & kitchen,personal care');
    const [filters, setFilters] = useState('plastic-free,recycled');
    const [maxItems, setMaxItems] = useState(5);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const submit = async () => {
      setLoading(true); setError(''); setResult(null);
      try {
        const body = {
          budget: Number(budget),
          preferences: {
            categories: categories.split(',').map(s => s.trim()).filter(Boolean),
            filters: filters.split(',').map(s => s.trim()).filter(Boolean),
            maxItems: Number(maxItems)
          }
        };
        const res = await fetch(API('/proposals'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error('Request failed');
        const data = await res.json();
        setResult(data);
      } catch (e) { setError(String(e)); } finally { setLoading(false); }
    };
    return h(Card, { title: 'AI B2B Proposal Generator' }, [
      h('div', {}, [
        h('label', {}, 'Budget (₹)'),
        h('input', { type: 'number', value: budget, onChange: (e) => setBudget(e.target.value) }),
        h('label', {}, 'Categories (comma separated)'),
        h('input', { value: categories, onChange: (e) => setCategories(e.target.value) }),
        h('label', {}, 'Filters (comma separated)'),
        h('input', { value: filters, onChange: (e) => setFilters(e.target.value) }),
        h('label', {}, 'Max Items'),
        h('input', { type: 'number', value: maxItems, onChange: (e) => setMaxItems(e.target.value) }),
        h('div', { className: 'row', style: { marginTop: 12 } }, [
          h('button', { className: 'btn', onClick: submit, disabled: loading }, loading ? 'Generating...' : 'Generate'),
          error ? h('span', { className: 'error' }, error) : null
        ])
      ]),
      result ? h('div', { style: { marginTop: 12 } }, [
        h('div', { className: 'row' }, [
          h('div', { className: 'stat' }, `Allocated ₹${result.budget_summary.allocated_budget}`),
          h('div', { className: 'stat' }, `Remaining ₹${result.budget_summary.remaining_budget}`)
        ]),
        h('div', { className: 'row' }, [
          h('button', { className: 'btn secondary', onClick: () => downloadJSONImage('B2B Proposal Result', result) }, 'Download Image')
        ]),
        h(JSONBlock, { data: result })
      ]) : null
    ]);
  }

  function Module3() {
    const [items, setItems] = useState('Bamboo Toothbrush x10');
    const [plastic, setPlastic] = useState(5);
    const [distance, setDistance] = useState(50);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const chartRef = React.useRef(null);
    useEffect(() => {
      if (!result || !chartRef.current) return;
      const cvs = chartRef.current;
      const ctx = cvs.getContext('2d');
      const w = (cvs.width = 520);
      const h = (cvs.height = 150);
      ctx.clearRect(0,0,w,h);
      const labels = ['Plastic Saved (g)', 'Carbon Avoided (kg)'];
      const values = [result.plastic_saved_grams || 0, result.carbon_avoided_kg || 0];
      const max = Math.max(...values) || 1;
      const barW = 200;
      ctx.font = '14px Inter, Arial';
      ctx.fillStyle = '#9fb7ad';
      ctx.fillText(labels[0], 16, 40);
      ctx.fillText(labels[1], 16, 110);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(180, 22, barW, 20);
      ctx.fillRect(180, 92, barW, 20);
      ctx.fillStyle = '#22c55e';
      const w1 = Math.max(6, (values[0] / max) * barW);
      const w2 = Math.max(6, (values[1] / max) * barW);
      ctx.fillRect(180, 22, w1, 20);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(180, 92, w2, 20);
      ctx.fillStyle = '#e5f7ef';
      ctx.fillText(String(values[0]), 180 + w1 + 8, 38);
      ctx.fillText(String(values[1]), 180 + w2 + 8, 108);
    }, [result]);
    const submit = async () => {
      setLoading(true); setError(''); setResult(null);
      try {
        const products = [{ name: items.split(' x')[0], quantity: Number(items.split(' x')[1] || 1) }];
        const body = {
          products,
          plasticWeightEstimatePerItemGrams: Number(plastic),
          distanceKmSaved: Number(distance)
        };
        const res = await fetch(API('/impact-reports'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error('Request failed');
        const data = await res.json();
        setResult(data);
      } catch (e) { setError(String(e)); } finally { setLoading(false); }
    };
    return h(Card, { title: 'AI Impact Reporting' }, [
      h('div', {}, [
        h('label', {}, 'Products (e.g., "Bamboo Toothbrush x10")'),
        h('input', { value: items, onChange: (e) => setItems(e.target.value) }),
        h('label', {}, 'Plastic per item (grams)'),
        h('input', { type: 'number', value: plastic, onChange: (e) => setPlastic(e.target.value) }),
        h('label', {}, 'Distance saved (km)'),
        h('input', { type: 'number', value: distance, onChange: (e) => setDistance(e.target.value) }),
        h('div', { className: 'row', style: { marginTop: 12 } }, [
          h('button', { className: 'btn', onClick: submit, disabled: loading }, loading ? 'Estimating...' : 'Estimate'),
          error ? h('span', { className: 'error' }, error) : null
        ])
      ]),
      result ? h('div', { style: { marginTop: 12 } }, [
        h('div', { className: 'row' }, [
          h('div', { className: 'stat' }, `Plastic Saved: ${result.plastic_saved_grams} g`),
          h('div', { className: 'stat' }, `Carbon Avoided: ${result.carbon_avoided_kg} kg`)
        ]),
        h('canvas', { ref: chartRef, style: { width: '100%', borderRadius: 8, marginTop: 10 }}),
        h('div', { className: 'row' }, [
          h('button', { className: 'btn secondary', onClick: () => downloadJSONImage('Impact Report', result) }, 'Download Image')
        ]),
        h(JSONBlock, { data: result })
      ]) : null
    ]);
  }

  function Module4() {
    const [msg, setMsg] = useState('');
    const [policy, setPolicy] = useState('Returns accepted within 7 days in original condition.');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const submit = async () => {
      setLoading(true); setError(''); setResult(null);
      try {
        const res = await fetch(API('/whatsapp'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customer_message: msg, return_policy_text: policy })
        });
        if (!res.ok) throw new Error('Request failed');
        const data = await res.json();
        setResult(data);
      } catch (e) { setError(String(e)); } finally { setLoading(false); }
    };
    return h(Card, { title: 'AI WhatsApp Support' }, [
      h('div', {}, [
        h('label', {}, 'Customer Message'),
        h('input', { value: msg, onChange: (e) => setMsg(e.target.value), placeholder: 'e.g., I want a refund...' }),
        h('label', {}, 'Return Policy'),
        h('textarea', { rows: 3, value: policy, onChange: (e) => setPolicy(e.target.value) }),
        h('div', { className: 'row', style: { marginTop: 12 } }, [
          h('button', { className: 'btn', onClick: submit, disabled: loading }, loading ? 'Processing...' : 'Send'),
          error ? h('span', { className: 'error' }, error) : null
        ])
      ]),
      result ? h('div', { style: { marginTop: 12 } }, h(JSONBlock, { data: result })) : null
    ]);
  }

  function Logs() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(() => {
      (async () => {
        try {
          const res = await fetch(API('/logs?limit=50'));
          if (!res.ok) throw new Error('Failed to load logs');
          const data = await res.json();
          setItems(data.items || []);
        } catch (e) { setError(String(e)); } finally { setLoading(false); }
      })();
    }, []);
    if (loading) return h('p', null, 'Loading logs...');
    if (error) return h('p', { className: 'error' }, error);
    return h('div', null, items.map((it) =>
      h('div', { key: it.id, className: 'card' }, [
        h('div', { className: 'row' }, [
          h('strong', null, it.module),
          h('span', { style: { color: '#6b7280', marginLeft: 8 } }, it.model || ''),
          h('span', { style: { marginLeft: 'auto', color: '#6b7280' } }, it.createdAt)
        ]),
        h('details', null, [
          h('summary', null, 'Prompt'),
          h('pre', { className: 'json' }, it.prompt)
        ]),
        h('details', null, [
          h('summary', null, 'Response'),
          h('pre', { className: 'json' }, it.response || '(no response)')
        ]),
        it.error ? h('p', { className: 'error' }, it.error) : null
      ])
    ));
  }

  function App() {
    const route = useHashRoute();
    useTheme();
    useEffect(() => {
      document.querySelectorAll('.nav-links a').forEach((a) => {
        a.classList.toggle('active', a.getAttribute('href') === route);
      });
    }, [route]);
    if (route.startsWith('#/module1')) return h(Module1);
    if (route.startsWith('#/module2')) return h(Module2);
    if (route.startsWith('#/module3')) return h(Module3);
    if (route.startsWith('#/module4')) return h(Module4);
    if (route.startsWith('#/logs')) return h(Logs);
    return h(Dashboard);
  }

  ReactDOM.createRoot(document.getElementById('root')).render(h(App));
})(); 

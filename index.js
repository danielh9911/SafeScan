// Packages
const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

// Setting up server
const app = express();
const port = 3000;
dotenv.config();

// Handles sending and receiving information with front end
app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

// Open Food Facts asks apps to identify themselves for traffic purposes
const headers = { 'User-Agent': 'SafeScan 1.0 (INST 377 student project)' };

// Cleans up tags
const clean = (tag) => tag.replace(/^[a-z]{2,3}:/, '').replace(/-/g, ' ');

// The preset choices on My List, with the Open Food Facts allergen tags and the ingredient
// words that count as a match for each. Anything else on a list is matched by its own name.
const PRESETS = {
  'milk': { tags: ['milk'], words: ['milk'] },
  'egg': { tags: ['eggs'], words: ['egg'] },
  'peanut': { tags: ['peanuts'], words: ['peanut'] },
  'soy': { tags: ['soybeans'], words: ['soy'] },
  'wheat': { tags: [], words: ['wheat'] },
  'tree nuts': { tags: ['nuts'], words: ['almond', 'hazelnut', 'cashew', 'walnut', 'pecan', 'pistachio', 'macadamia'] },
  'shellfish': { tags: ['crustaceans', 'molluscs'], words: ['shrimp', 'prawn', 'crab', 'lobster', 'clam', 'mussel', 'oyster', 'scallop', 'squid'] },
  'fish': { tags: ['fish'], words: ['fish'] },
  'sesame': { tags: ['sesame seeds'], words: ['sesame'] },
  'gluten': { tags: ['gluten'], words: ['gluten', 'wheat', 'barley', 'rye'] },
  'mustard': { tags: ['mustard'], words: ['mustard'] },
  'celery': { tags: ['celery'], words: ['celery'] },
  'lupin': { tags: ['lupin'], words: ['lupin'] },
  'sulphites': { tags: ['sulphur dioxide and sulphites'], words: ['sulphite', 'sulfite'] },
};

// Does this list of tags (or the ingredients text) include something on the avoid list?
const tagMatch = (term, tags) => tags.some((t) => (PRESETS[term] ? PRESETS[term].tags.includes(t) : t.includes(term)));
const wordMatch = (term, ingredients) => (PRESETS[term]?.words ?? [term]).some((w) => ingredients.toLowerCase().includes(w));

// Search results can give text as one value per language, like { en: "Sugar, salt" }.
const text = (value) => (typeof value === 'object' && value ? value.en || value.main || '' : value || '');

// GET /api/preferences -> the visitor's avoid list (reads the database)
app.get('/api/preferences', async (req, res) => {
  const { data, error } = await supabase
    .from('preferences')
    .select('avoid_list')
    .eq('visitor_id', req.get('sendVisitorId'))
    .maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ avoid: data?.avoid_list ?? [] });
});

// POST /api/preferences { avoid: ['milk', 'egg'] } -> saves the avoid list (writes the database)
app.post('/api/preferences', async (req, res) => {
  const { error } = await supabase
    .from('preferences')
    .upsert({ visitor_id: req.get('sendVisitorId'), avoid_list: req.body.avoid });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ avoid: req.body.avoid });
});

// GET /api/history -> the visitor's 50 most recent checks (reads the database)
app.get('/api/history', async (req, res) => {
  const { data, error } = await supabase
    .from('scans')
    .select('product_name, flagged, is_safe, scanned_at')
    .eq('visitor_id', req.get('sendVisitorId'))
    .order('scanned_at', { ascending: false })
    .limit(50);
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// Looks the product up on Open Food Facts, checks it against the visitor's avoid list,
// saves the check to the database, and returns the result.
app.get('/api/product/:barcode', async (req, res) => {
  const visitorId = req.get('sendVisitorId');
  const barcode = req.params.barcode;

  const off = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`, { headers }).catch(() => null);
  const data = await off?.json().catch(() => null);
  if (!data?.product) return res.status(404).json({ error: 'Product not found in Open Food Facts.' });

  const p = data.product;
  const allergens = (p.allergens_tags ?? []).map(clean);
  const traces = (p.traces_tags ?? []).map(clean);
  const ingredients = p.ingredients_text_en || p.ingredients_text || '';

  const { data: prefs } = await supabase.from('preferences').select('avoid_list').eq('visitor_id', visitorId).maybeSingle();
  const avoid = prefs?.avoid_list ?? [];
  const contains = avoid.filter((term) => tagMatch(term, allergens) || wordMatch(term, ingredients));
  const mayContain = avoid.filter((term) => !contains.includes(term) && tagMatch(term, traces));
  const flagged = contains.concat(mayContain);
  const name = p.product_name || 'Unknown product';
  const safe = flagged.length === 0;

  await supabase.from('scans').insert({ visitor_id: visitorId, barcode, product_name: name, flagged, is_safe: safe });
  res.json({ barcode, name, image: p.image_front_small_url || null, allergens, traces, ingredients, contains, mayContain, safe });
});

// GET /api/search?q=nutella -> the 20 most-scanned matching products (external API), most information first
app.get('/api/search', async (req, res) => {
  const fields = 'code,product_name,brands,image_front_small_url,allergens,traces,ingredients_text,ingredients_text_en';
  const off = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(req.query.q)}&page_size=20&sort_by=-unique_scans_n&fields=${fields}`, { headers }).catch(() => null);
  if (!off?.ok) return res.status(502).json({ error: 'Open Food Facts search is down right now. Try again in a few minutes, or type the barcode instead.' });

  const results = (await off.json()).hits.map((p) => {
    const has = {
      allergens: p.allergens?.length > 0,
      traces: p.traces?.length > 0,
      ingredients: Boolean(text(p.ingredients_text_en) || text(p.ingredients_text)),
    };
    const infoCount = has.allergens + has.traces + has.ingredients;
    const brands = [].concat(p.brands ?? []).map(clean).join(', ');
    return { code: p.code, product_name: text(p.product_name), brands, image: p.image_front_small_url || null, has, infoCount };
  });

  res.json(results.sort((a, b) => b.infoCount - a.infoCount));
});

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);
});

module.exports = app;

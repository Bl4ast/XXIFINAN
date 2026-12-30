import { CONFIG } from '../config.js';
export async function pull(itemIds, secret) {
  if (!CONFIG.PROXY_URL) throw new Error('Preencha PROXY_URL em js/config.js.');
  const results = [];
  for (const itemId of itemIds.split(',').map(id => id.trim()).filter(Boolean)) {
    const res = await fetch(CONFIG.PROXY_URL, { method: 'POST', body: JSON.stringify({ itemId, secret }) });
    const json = await res.json();
    if (json.error) throw new Error(json.error);
    results.push(json);
  }
  const banks = results.flatMap(r => r.accounts).filter(a => a.type === 'BANK');
  return {
    balance: banks.length ? Math.round(banks.reduce((s, a) => s + a.balance, 0) * 100) : null,
    transactions: results.flatMap(r => r.transactions).filter(t => t.category !== 'Credit card payment').map(t => ({
      id: `pl:${t.id}`,
      date: t.date.slice(0, 10),
      note: t.description,
      cents: Math.round(Math.abs(t.amount) * 100),
      type: t.type === 'CREDIT' ? 'income' : 'expense',
      category: t.type === 'CREDIT' ? 'Receitas' : 'Outros'
    }))
  };
}

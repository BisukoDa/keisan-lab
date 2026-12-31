// 児童手当の月額計算（令和6年10月分以降の制度）
// 支給額（児童1人・月額）：3歳未満 15,000円／3歳〜高校生年代 10,000円／第3子以降は年齢にかかわらず 30,000円
// 「第3子以降」は、22歳に達した後の最初の3月31日までの上の子（親が経済的負担をしている場合）を含め、年上から数えて3人目以降。
// 高校卒業後の上の子は、人数には数えるが手当は支給されない。所得制限なし。
// 年上の順は「上の子（高校卒業後）→ 3歳〜高校生年代 → 3歳未満」と仮定する。同じ区分の中の順序は合計に影響しない。

export const inputs = [
  { id: 'older', label: '高校卒業後〜22歳年度末の上の子', type: 'number', unit: '人', default: 0, min: 0, max: 10, step: 1, help: '18歳の年度末を過ぎ、22歳に達した後の最初の3月31日までの子で、親が生活費などを負担している人数。手当は出ませんが、第3子以降の数え方に入ります。' },
  { id: 'school', label: '3歳〜高校生年代の子', type: 'number', unit: '人', default: 1, min: 0, max: 10, step: 1, help: '3歳以上で、18歳に達した後の最初の3月31日までの子の人数。' },
  { id: 'infant', label: '3歳未満の子', type: 'number', unit: '人', default: 1, min: 0, max: 10, step: 1, help: '0歳から3歳になる前までの子の人数。' },
];

export function calculate({ older, school, infant }) {
  const v = { older, school, infant };
  for (const x of Object.values(v)) {
    if (!Number.isFinite(x)) return { error: '人数はすべて数値で入力してください（いない場合は 0）。' };
    if (!Number.isInteger(x)) return { error: '人数は整数で入力してください。' };
    if (x < 0) return { error: '人数は 0 以上で入力してください。' };
    if (x > 10) return { error: '人数は各区分とも 10 人以下で入力してください。' };
  }
  if (school + infant === 0) return { error: '手当の対象になる子（3歳未満、または3歳〜高校生年代）を1人以上入力してください。' };

  // 年上から順に並べる
  const kids = [];
  for (let i = 0; i < older; i++) kids.push('older');
  for (let i = 0; i < school; i++) kids.push('school');
  for (let i = 0; i < infant; i++) kids.push('infant');

  const groups = { infant: { label: '3歳未満', n: 0, amount: 0 }, school: { label: '3歳〜高校生年代', n: 0, amount: 0 } };
  const rows = [];
  let monthly = 0;
  kids.forEach((k, idx) => {
    const order = idx + 1;
    if (k === 'older') return;
    const amount = order >= 3 ? 30000 : (k === 'infant' ? 15000 : 10000);
    monthly += amount;
    rows.push([`第${order}子`, groups[k].label, amount, amount * 12]);
  });

  return {
    items: [
      { label: '毎月の手当の合計（目安）', value: monthly, unit: '円', primary: true },
      { label: '偶数月の1回あたりの支給額（2か月分）', value: monthly * 2, unit: '円' },
      { label: '1年間の合計', value: monthly * 12, unit: '円' },
    ],
    table: { caption: '子ども別の月額と年額', headers: ['年上から数えた順', '区分', '月額（円）', '年額（円）'], rows },
    notes: [
      '所得制限はありません。支給は2月・4月・6月・8月・10月・12月で、それぞれ前の2か月分がまとめて支払われます。',
      '3歳の誕生日をまたぐ月など、年の途中で区分が変わる場合は、変わった後の月から金額が変わります。このツールは今の人数で1年分を計算した目安です。',
      '高校卒業後の上の子は、手当は出ませんが第3子以降の人数には数えます。実際に数えられるかどうかは、親が経済的な負担をしているかなどの条件で決まるため、市区町村で確認してください。',
    ],
  };
}

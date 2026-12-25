
export default async function handler(req, res) {
  const mint = String(req.query.mint || '');

  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) {
    return res.status(400).json({
      error: 'That is not a Solana token address.'
    });
  }

  const rpc = async (method) => {
    const response = await fetch(process.env.RPC_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params: [mint]
      })
    });

    const data = await response.json();

    if (data.error) throw new Error(data.error.message);

    return data.result.value;
  };

  try {
    const [supply, accounts] = await Promise.all([
      rpc('getTokenSupply'),
      rpc('getTokenLargestAccounts')
    ]);

    const top = accounts.slice(0, 10).reduce(
      (sum, account) => sum + Number(account.amount),
      0
    );

    const percentage = (top / Number(supply.amount)) * 100;

    return res.status(200).json({
      top10: percentage
    });

  } catch (error) {
    console.error(error);

    return res.status(502).json({
      error: 'Could not read that token. Check the address and try again.'
    });
  }
}

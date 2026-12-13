import { provider, modelName } from './_lib.js'
export default function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  res.status(200).json({ ai: !!provider(), provider: provider(), model: modelName() })
}

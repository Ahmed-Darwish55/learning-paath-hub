import { hasKey, MODEL } from './_lib.js'
export default function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  res.status(200).json({ ai: hasKey(), model: hasKey() ? MODEL : null })
}

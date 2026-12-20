import { hashPassword } from './password.js'

async function main() {
  const plain = process.argv[2] ?? 'DemoQuest@2026'
  const hash = await hashPassword(plain)
  console.log(hash)
}

main()

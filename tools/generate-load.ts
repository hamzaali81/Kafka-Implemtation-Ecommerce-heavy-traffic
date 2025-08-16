import * as dotenv from 'dotenv'
dotenv.config()
import { Kafka, Partitioners, logLevel } from 'kafkajs'
import { randomUUID } from 'crypto'

const brokers = (process.env.KAFKA_BROKERS || 'localhost:9094').split(',')
const topic = process.env.ORDERS_TOPIC || 'orders.created'

async function main() {
  const count = parseInt(process.argv[2] || '100000', 10)
  const payloadBytes = parseInt(process.argv[3] || '64', 10)

  const kafka = new Kafka({ brokers, clientId: 'load-gen', logLevel: logLevel.NOTHING })
  const producer = kafka.producer({ allowAutoTopicCreation: true, createPartitioner: Partitioners.DefaultPartitioner })
  await producer.connect()

  const pad = (n: number) => 'x'.repeat(Math.max(0, n))
  const batchSize = 5000

  console.log(`Producing ${count} messages -> ${topic}`)
  for (let i = 0; i < count; i += batchSize) {
    const slice = Math.min(batchSize, count - i)
    const messages = new Array(slice).fill(0).map(() => {
      const evt = {
        id: randomUUID(),
        customerId: 'c_' + Math.floor(Math.random() * 1e6),
        amount: Math.round(Math.random() * 50000) / 100,
        payload: pad(payloadBytes),
        ts: Date.now(),
      }
      return { key: evt.id, value: JSON.stringify(evt) }
    })
    await producer.send({ topic, messages, acks: -1, compression: 1 })
    process.stdout.write(`\rSent ${i + slice}/${count}`)
  }

  console.log('\nDone.')
  await producer.disconnect()
}

main().catch((e) => { console.error(e); process.exit(1) })

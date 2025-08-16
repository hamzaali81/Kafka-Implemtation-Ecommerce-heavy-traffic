import React, { useEffect, useRef, useState } from 'react'

const API_BASE = 'http://localhost:3001'
const METRICS_SSE = 'http://localhost:3002/metrics/sse'

function number(n?: number) {
  if (n === undefined) return '-'
  return new Intl.NumberFormat().format(n)
}

export default function App() {
  const [count, setCount] = useState(10000)
  const [payloadBytes, setPayloadBytes] = useState(256)
  const [sending, setSending] = useState(false)

  const [processedPerSec, setProcessedPerSec] = useState<number>()
  const [processedTotal, setProcessedTotal] = useState<number>()
  const [errorsTotal, setErrorsTotal] = useState<number>()
  const [p50, setP50] = useState<number>()
  const [p95, setP95] = useState<number>()

  useEffect(() => {
    const es = new EventSource(METRICS_SSE)
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data)
        setProcessedPerSec(data.processedPerSec)
        setProcessedTotal(data.processedTotal)
        setErrorsTotal(data.errorsTotal)
        setP50(data.p50)
        setP95(data.p95)
      } catch {}
    }
    return () => es.close()
  }, [])

  async function send() {
    setSending(true)
    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count, payloadBytes }),
      })
      const json = await res.json()
      console.log('Sent', json)
    } catch (e) {
      alert('Failed to send load. Is API running?')
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h1>Kafka High-Throughput Demo</h1>
      <p>Trigger bulk events and watch live <b>throughput</b> & <b>latency</b>.</p>

      <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 24 }}>
        <div style={{ padding: 16, border: '1px solid #ddd', borderRadius: 12 }}>
          <h3>Load Generator</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            <label>
              Count:&nbsp;
              <input type="number" value={count} onChange={e => setCount(parseInt(e.target.value || '0', 10))} min={1} />
            </label>
            <label>
              Payload bytes per message:&nbsp;
              <input type="number" value={payloadBytes} onChange={e => setPayloadBytes(parseInt(e.target.value || '0', 10))} min={0} />
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => { setCount(10000); setPayloadBytes(256); }}>10k</button>
              <button onClick={() => { setCount(100000); setPayloadBytes(64); }}>100k</button>
              <button onClick={() => { setCount(1000000); setPayloadBytes(16); }}>1M</button>
            </div>
            <button onClick={send} disabled={sending} style={{ padding: '8px 16px' }}>
              {sending ? 'Sending...' : `Send ${number(count)} messages`}
            </button>
          </div>
        </div>

        <div style={{ padding: 16, border: '1px solid #ddd', borderRadius: 12 }}>
          <h3>Live Metrics (from Processor)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Metric label="Processed/sec" value={number(processedPerSec)} />
            <Metric label="Processed total" value={number(processedTotal)} />
            <Metric label="Errors total" value={number(errorsTotal)} />
            <Metric label="p50 (ms)" value={number(p50)} />
            <Metric label="p95 (ms)" value={number(p95)} />
          </div>
          <small>Metrics update every second via SSE.</small>
        </div>
      </section>

      <section style={{ marginTop: 24, padding: 16, border: '1px solid #eee', borderRadius: 12 }}>
        <h3>Tips</h3>
        <ul>
          <li>Check Kafka UI at <a href="http://localhost:8080" target="_blank">localhost:8080</a> to watch partitions & consumer lag.</li>
          <li>Increase partitions for more parallelism. Scale the processor by running multiple instances.</li>
          <li>Reduce payload bytes to see how throughput climbs with compression & batching.</li>
        </ul>
      </section>
    </div>
  )
}

function Metric({ label, value }: { label: string, value: string }) {
  return (
    <div style={{ padding: 12, border: '1px solid #f0f0f0', borderRadius: 8, background: '#fafafa' }}>
      <div style={{ color: '#555', fontSize: 12 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 600 }}>{value}</div>
    </div>
  )
}

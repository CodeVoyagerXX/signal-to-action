export interface AnalyseStreamRequest {
	query: string
	session_id: string
	use_mock?: boolean
}

export interface AnalyseStreamChunk {
	node?: string
	action?: string
	text?: string
	widget?: Record<string, unknown>
	asset?: Record<string, unknown>
	source?: string
	error?: string
	detail?: string
	done?: boolean
	status?: string
	type?: string // 'thinking', 'response', etc.
	domain?: string // research domain name (e.g., 'market', 'competitor')
	summary?: string // thinking/research summary
	opportunities?: string[] // research opportunities
	risks?: string[] // research risks
}

interface StreamHandlers {
	onChunk: (chunk: AnalyseStreamChunk) => void
	signal?: AbortSignal
}

const configuredBase = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '')
const fallbackBase = process.env.NEXT_PUBLIC_BACKEND_FALLBACK_URL?.replace(/\/$/, '')

const API_BASES = Array.from(new Set([configuredBase, 'http://localhost:8000', fallbackBase])).filter(
	(value): value is string => Boolean(value)
)

function isRecoverableChunkTermination(error: unknown): boolean {
	const message = error instanceof Error ? error.message : String(error)
	const lower = message.toLowerCase()
	return (
		lower.includes('incomplete chunked encoding') ||
		lower.includes('err_incomplete_chunked_encoding') ||
		lower.includes('networkerror') ||
		lower.includes('failed to fetch')
	)
}

function parseSseFrame(frame: string): AnalyseStreamChunk[] {
	const dataLines: string[] = []
	const lines = frame.split(/\r?\n/)

	for (const rawLine of lines) {
		if (!rawLine.startsWith('data:')) continue
		dataLines.push(rawLine.slice(5).trim())
	}

	if (dataLines.length === 0) return []

	const data = dataLines.join('\n').trim()
	if (!data) return []

	if (data === '[DONE]') {
		return [{ done: true, status: 'complete' }]
	}

	try {
		return [JSON.parse(data) as AnalyseStreamChunk]
	} catch {
		return [{ text: data }]
	}
}

function findFrameBoundary(buffer: string): { index: number; separatorLength: number } | null {
	const lfBoundary = buffer.indexOf('\n\n')
	const crlfBoundary = buffer.indexOf('\r\n\r\n')

	if (lfBoundary === -1 && crlfBoundary === -1) return null
	if (lfBoundary === -1) return { index: crlfBoundary, separatorLength: 4 }
	if (crlfBoundary === -1) return { index: lfBoundary, separatorLength: 2 }

	return lfBoundary < crlfBoundary
		? { index: lfBoundary, separatorLength: 2 }
		: { index: crlfBoundary, separatorLength: 4 }
}

async function openAnalyseStream(
	baseUrl: string,
	payload: AnalyseStreamRequest,
	signal?: AbortSignal
): Promise<Response> {
	return fetch(`${baseUrl}/v1/analyse/stream`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload),
		signal,
	})
}

export async function streamAnalyse(
	payload: AnalyseStreamRequest,
	handlers: StreamHandlers
): Promise<void> {
	let lastError: unknown

	for (const baseUrl of API_BASES) {
		let receivedAnyChunk = false

		try {
			const response = await openAnalyseStream(baseUrl, payload, handlers.signal)

			if (!response.ok) {
				const errorText = await response.text()
				throw new Error(errorText || `Request failed (${response.status})`)
			}

			if (!response.body) {
				throw new Error('Streaming response body is missing.')
			}

			const reader = response.body.getReader()
			const decoder = new TextDecoder()
			let buffer = ''

			while (true) {
				const { value, done } = await reader.read()
				if (done) break

				buffer += decoder.decode(value, { stream: true })

				let boundary = findFrameBoundary(buffer)
				while (boundary) {
					const frame = buffer.slice(0, boundary.index)
					buffer = buffer.slice(boundary.index + boundary.separatorLength)

					const chunks = parseSseFrame(frame)
					for (const chunk of chunks) {
						receivedAnyChunk = true
						handlers.onChunk(chunk)
					}

					boundary = findFrameBoundary(buffer)
				}
			}

			if (buffer.trim()) {
				const trailing = parseSseFrame(buffer)
				for (const chunk of trailing) {
					receivedAnyChunk = true
					handlers.onChunk(chunk)
				}
			}

			return
		} catch (error) {
			if (handlers.signal?.aborted) {
				throw error
			}

			// Some browsers report an incomplete chunked encoding error even after valid SSE chunks.
			if (receivedAnyChunk && isRecoverableChunkTermination(error)) {
				return
			}

			lastError = error
		}
	}

	throw lastError ?? new Error('Unable to connect to backend stream.')
}

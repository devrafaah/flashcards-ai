import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { ChunkCardsSchema, type Flashcard } from "../schemas/flashcard";
import { createClaudeModel } from "../lib/claude";

export async function gerarFlashcards(textoExtraido: string, titulo: string, progresso?: (done: number, total: number) => void, signal?: AbortSignal) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize:    4000,
    chunkOverlap: 400,
  });

  const chunks = await splitter.createDocuments([textoExtraido]);

  progresso?.(0, chunks.length);
  const model = createClaudeModel();

  const modelComSchema = model.withStructuredOutput(ChunkCardsSchema);

  const todosCards: Flashcard[] = [];

  const gerarTrecho = (texto: string) =>
    modelComSchema.invoke([
      {
        role: "system",
        content: `Você é um especialista em criar flashcards de estudo acadêmico.
Gere pares de pergunta e resposta a partir do texto fornecido.
Cada card deve ter pergunta clara, resposta completa, número da página estimado e nível de dificuldade.`,
      },
      {
        role: "user",
        content: texto,
      },
    ], { signal });

  const trechosPorLote = 2;
  for (let inicio = 0; inicio < chunks.length; inicio += trechosPorLote) {
    signal?.throwIfAborted();
    const lote = chunks.slice(inicio, inicio + trechosPorLote);
    const resultados = await Promise.all(lote.map(chunk => gerarTrecho(chunk.pageContent)));
    for (const resultado of resultados) todosCards.push(...resultado.cards);
    progresso?.(inicio + lote.length, chunks.length);
  }

  return { titulo, cards: todosCards };
}

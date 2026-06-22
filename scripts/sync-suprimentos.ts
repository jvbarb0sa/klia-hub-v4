import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import crypto from 'crypto';
import { z } from 'zod';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Constants
const CACHE_DIR = path.join(process.cwd(), '.cache', 'suprimentos');
const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const TARGET_FILE = path.join(CACHE_DIR, 'project', 'project', 'controlador', 'obras-importadas.js');
const REPO_URL = 'git@github.com:lucaskleng/SUPRIMENTOS.git';

// Schemas (Zod) for Validation (Fail-Fast Approach)
const MaterialSchema = z.object({
  id: z.string().optional(), // Can be injected if missing
  codigo: z.string(),
  descricao: z.string(),
  fabricante: z.string(),
  tipo: z.string(),
  necessaria: z.number(),
  estoque: z.number().default(0),
  reservado: z.number().default(0),
  comprado: z.number().default(0),
  baixa: z.boolean().optional(),
  prazo: z.string().optional().nullable()
});

const QuadroSchema = z.object({
  id: z.string(),
  codigo: z.string(),
  tipo: z.string(),
  norma: z.string().optional().nullable(),
  qtd: z.number().default(1),
  detalhado: z.boolean(),
  valorUnit: z.number().optional(),
  valorTotal: z.number().optional(),
  materiais: z.array(MaterialSchema).default([])
});

const ObraMetaSchema = z.object({
  proposta: z.string(),
  codigo: z.string(),
  nome: z.string(),
  cliente: z.string(),
  contato: z.string().optional(),
  engResp: z.string().optional(),
  valorTotal: z.string().optional(),
  valorNum: z.number().optional(),
  percMaterial: z.number().optional(),
  prazo: z.string().optional(),
  totalItens: z.number().optional(),
  local: z.string().optional(),
  responsavel: z.string().optional(),
  data: z.string().optional()
});

// Since we have nexus710 and lotus_tower, we'll try to extract them generically
// The JS file likely exports something to window. We'll parse it.

function generateHash(content: string) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

async function main() {
  console.log('🦇 Iniciando Sync Suprimentos (Batman Mode)...');

  // 1. Setup & Clone
  if (fs.existsSync(CACHE_DIR)) {
    fs.rmSync(CACHE_DIR, { recursive: true, force: true });
  }

  console.log(`📥 Clonando repositório: ${REPO_URL}`);
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    execSync(`git clone --depth 1 ${REPO_URL} project`, { cwd: CACHE_DIR, stdio: 'ignore' });
  } catch (error) {
    console.error('❌ Erro ao clonar o repositório:', error);
    process.exit(1);
  }

  if (!fs.existsSync(TARGET_FILE)) {
    console.error('❌ Arquivo alvo não encontrado:', TARGET_FILE);
    process.exit(1);
  }

  // 2. Parse JS file
  console.log('🔍 Analisando e validando payload...');
  const content = fs.readFileSync(TARGET_FILE, 'utf-8');
  
  // Custom Regex for `window.KL_IMPORTED = {...};` or similar logic
  // If the file exports multiple variables, we should execute it in a safe VM context,
  // but a simple regex often works. However, to be invincible against arbitrary JS, 
  // we'll run it in a Node VM.
  
  const vm = await import('vm');
  const sandbox = { window: {} as any, KL_OBRAS: {} as any, module: { exports: {} } };
  try {
    vm.createContext(sandbox);
    vm.runInContext(content, sandbox);
  } catch (err) {
    console.warn('⚠️ Falha leve na execução do contexto VM, tentando via Regex...');
  }

  // Determine the payload structure based on the Lucas repository's actual format
  // I know lotus_tower is exported. Let's look for "LOTUS" and "NEXUS 710".
  // We'll write this script generically to process `window.KL_IMPORTED` or `sandbox.KL_OBRAS`
  
  // NOTE: This will be refined based on what's actually in `obras-importadas.js`
  let rawData = sandbox.window.KL_IMPORTED || sandbox.KL_OBRAS;
  if (!rawData && content.includes('window.KL_IMPORTED')) {
    const match = content.match(/window\.KL_IMPORTED\s*=\s*(\{[\s\S]*?\})(;|$)/);
    if (match) {
      try {
        rawData = JSON.parse(match[1]);
      } catch (e) {
        console.error('Regex parse error:', e);
      }
    }
  }
  
  if (!rawData) {
    console.error('❌ Não foi possível extrair a variável do payload.');
    process.exit(1);
  }

  // If rawData has multiple projects, process them. If it's a single one, process it.
  const projectsToSync = [
    { key: 'LOTUS', filename: 'lotusTower.ts', exportSuffix: '_LOTUS', payload: rawData.lotus || rawData },
    // NEXUS is already fixed, but we could sync it if we want.
  ];

  let hasChanges = false;

  for (const proj of projectsToSync) {
    if (!proj.payload || !proj.payload.obra) continue;

    console.log(`🛡️  Validando schema de [${proj.key}] com Zod...`);
    const parsedObra = ObraMetaSchema.safeParse(proj.payload.obra);
    const parsedQuadros = z.array(QuadroSchema).safeParse(proj.payload.quadros);

    if (!parsedObra.success || !parsedQuadros.success) {
      console.error(`❌ Zod Validation Error em ${proj.key}:`, parsedObra.error || parsedQuadros.error);
      process.exit(1);
    }

    // 3. Generate TypeScript content
    const tsContent = `// BOM real — Proposta ${parsedObra.data.proposta} · ${parsedObra.data.codigo} · ${parsedObra.data.cliente}
// Auto-gerado e sincronizado pelo KLIA ETL Pipeline
// NÂO EDITE MANUALMENTE.

import type { Obra, Quadro } from './nexus710';

export const OBRA_META${proj.exportSuffix}: Obra = ${JSON.stringify(parsedObra.data, null, 2)};

export const QUADROS${proj.exportSuffix}: Quadro[] = ${JSON.stringify(parsedQuadros.data, null, 2)};
`;

    const outputPath = path.join(DATA_DIR, proj.filename);
    
    // 4. Performance: Check Hash
    let existingContent = '';
    if (fs.existsSync(outputPath)) {
      existingContent = fs.readFileSync(outputPath, 'utf-8');
    }

    if (generateHash(existingContent) !== generateHash(tsContent)) {
      console.log(`📝 Atualizando arquivo: ${proj.filename}`);
      fs.writeFileSync(outputPath, tsContent, 'utf-8');
      hasChanges = true;
    } else {
      console.log(`✅ Nenhum dado novo para ${proj.filename}. Skipping.`);
    }
  }

  console.log('🧹 Limpando cache...');
  fs.rmSync(CACHE_DIR, { recursive: true, force: true });

  if (hasChanges) {
    console.log('✨ Sync concluído com mudanças. Github Actions fará o commit.');
  } else {
    console.log('✨ Sync concluído. Tudo já estava atualizado.');
  }
}

main().catch(console.error);

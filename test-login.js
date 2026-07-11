import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://uonwupumqgxpynwqgkgw.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvbnd1cHVtcWd4cHlud3Fna2d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4Njc2MDYsImV4cCI6MjA4OTQ0MzYwNn0.rzhvrGoLgu16YeakJkhRgo_dEVxRBbclEP4x0WkNA0c'
)

async function testFrontendQueries() {
  console.log('Tentando login com joao@klengenharia.com.br...')
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'joao@klengenharia.com.br',
    password: 'Joao16499*#',
  })
  
  if (authError) {
    console.error('Login error:', JSON.stringify(authError, null, 2))
    console.error('Raw Error:', authError)
    return
  }
  
  console.log('Login efetuado com sucesso! User ID:', authData.user.id)
  
  const testQueries = {
    profile: () => supabase.from('profiles').select('*').eq('id', authData.user.id).single(),
    clients: () => supabase.from('clients').select('id, name, company, cnpj, email, phone, logo_url').is('deleted_at', null),
    team_members: () => supabase.from('team_members').select('id, name, role, email, avatar').is('deleted_at', null),
    projects: () => supabase.from('projects').select('id, name, client_id, status, current_stage_id, start_date, deadline, budget, spent, description, address, cep, city, state, neighborhood, latitude, longitude').is('deleted_at', null),
    stages: () => supabase.from('stages').select('id, project_id, name, order, status, leader_id, member_ids, start_date, end_date, progress').is('deleted_at', null),
    checklist_items: () => supabase.from('checklist_items').select('id, stage_id, label, completed, completed_at, order').is('deleted_at', null),
    updates: () => supabase.from('updates').select('id, project_id, stage_id, title, content, created_at, author_id, is_client_visible').is('deleted_at', null)
  }

  for (const [name, runQuery] of Object.entries(testQueries)) {
    console.log(`--- Testando query exata para: ${name} ---`)
    const { data, error } = await runQuery()
    if (error) {
      console.error(`ERRO [${name}]:`, error.message, '| Code:', error.code, '| Details:', error.details)
    } else {
      if (name === 'profile') console.log(`SUCESSO [${name}]:`, data)
      else console.log(`SUCESSO [${name}]:`, data.length, 'registros encontrados.')
    }
  }
}

testFrontendQueries()

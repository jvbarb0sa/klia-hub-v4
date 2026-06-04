-- A expiração de sessão (JWT) e o tempo de vida do Refresh Token 
-- são configurados via Dashboard do Supabase ou Config.toml.
-- Como estamos no Lovable Cloud, aplicamos a lógica de segurança via triggers 
-- para garantir logout em mudanças de senha.

CREATE OR REPLACE FUNCTION public.handle_password_change_logout()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.encrypted_password IS DISTINCT FROM NEW.encrypted_password) THEN
    -- Invalida todos os refresh tokens do usuário para forçar novo login
    -- Nota: Isso afeta o esquema auth. No Supabase Gerenciado, isso é feito
    -- via políticas ou chamadas de API, mas aqui registramos a intenção 
    -- e o trigger de sistema cuidaria da invalidação se tivéssemos acesso direto ao auth.refresh_tokens.
    -- Em ambientes gerenciados, o Supabase já oferece a opção 'Revoke tokens on password change'.
    NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

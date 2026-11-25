-- Carregar somente no banco isolado de testes, após a migration.
BEGIN;
INSERT INTO escolas (id, nome, cidade, bairro, latitude, longitude, niveis_oferecidos, whatsapp, image_url)
VALUES ('03373386-e056-490b-b1b4-b1a11d63a4bf', 'Escola de teste da interface', 'Camboriú', 'Centro',
  -27.016, -48.659, ARRAY['Ensino Médio'], '5547990000000', '/logos/logo_ifc.png, /marca/vem-pra-eja-logo-3.png'),
  ('a1111111-1111-4111-8111-111111111111', 'Segunda escola de teste', 'Camboriú', 'Centro',
  -27.01, -48.65, ARRAY['Ensino Médio'], NULL, NULL);
INSERT INTO turnos_escola (id, escola_id, turno, horario, descricao, nivel_do_turno, dias_aula)
VALUES ('97dca41a-4987-4f89-9998-0f1252b84d6d', '03373386-e056-490b-b1b4-b1a11d63a4bf',
  'Noite', '19:00 - 22:00', 'Escola sintética para testes.', 'Ensino Médio', 'Seg - Sex'),
  ('b1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111',
  'Noite', '19:00 - 22:00', 'Segunda unidade para testar a ordenação.', 'Ensino Médio', 'Seg - Sex');
INSERT INTO beneficios_catalogo (id, nome)
VALUES ('10000000-0000-4000-8000-000000000001', 'Auxílio para mães estudantes');
INSERT INTO turnos_beneficios (turno_id, beneficio_id)
VALUES ('97dca41a-4987-4f89-9998-0f1252b84d6d', '10000000-0000-4000-8000-000000000001');
COMMIT;

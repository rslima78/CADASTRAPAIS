'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Users,
  GraduationCap,
  Phone,
  ArrowRight,
  Download,
  Check,
  Plus,
  Pencil,
  RefreshCw,
  X,
  UserRound,
  CheckCheck,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  normalizar,
  formatarTelefone,
  telefoneValido,
  dataBR,
  parentescos,
  type Estudante,
  type Contato,
} from '@/lib/contatos';
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  const data = await r.json();
  if (!r.ok)
    throw Error(
      (data as { error?: string }).error ||
        'Não foi possível concluir. Tente novamente.',
    );
  return data as T;
}
export default function Home() {
  const [estudantes, setEstudantes] = useState<Estudante[]>([]),
    [contatos, setContatos] = useState<Contato[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState(''),
    [tab, setTab] = useState('cadastro'),
    [turma, setTurma] = useState('todas'),
    [limit, setLimit] = useState(30);
  const [selected, setSelected] = useState<Estudante | null>(null),
    [editing, setEditing] = useState<Contato | null>(null),
    [relation, setRelation] = useState('Mãe'),
    [name, setName] = useState(''),
    [phone, setPhone] = useState(''),
    [saving, setSaving] = useState(false),
    [formError, setFormError] = useState(''),
    [exportOpen, setExportOpen] = useState(false),
    [exporting, setExporting] = useState(false),
    [carry, setCarry] = useState<{
      nome: string;
      telefone: string;
      parentesco: string;
    } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null),
    phoneRef = useRef<HTMLInputElement>(null),
    nameRef = useRef<HTMLInputElement>(null),
    requestId = useRef('');
  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, c] = await Promise.all([
        api<Estudante[]>('/api/estudantes'),
        api<Contato[]>('/api/contatos'),
      ]);
      setEstudantes(s);
      setContatos(c);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(t);
  }, [notice]);
  const results = useMemo(() => {
    const parts = normalizar(query).trim().split(/\s+/);
    return query.trim().length < 2
      ? []
      : estudantes
          .filter((s) => parts.every((p) => normalizar(s.nome).includes(p)))
          .slice(0, 60);
  }, [query, estudantes]);
  const classes = useMemo(
    () =>
      [...new Set(estudantes.map((s) => s.turma))].sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      ),
    [estudantes],
  );
  const shown = contatos.filter(
    (c) =>
      (turma === 'todas' || c.turma === turma) &&
      normalizar(c.estudante + ' ' + c.responsavel + ' ' + c.telefone).includes(
        normalizar(filter),
      ),
  );
  const savedStudents = new Set(contatos.map((c) => c.estudante_id));
  function open(s: Estudante, c?: Contato) {
    setSelected(s);
    setEditing(c || null);
    setFormError('');
    requestId.current = c?.id || crypto.randomUUID();
    setRelation(c?.parentesco || carry?.parentesco || 'Mãe');
    setName(c?.responsavel || carry?.nome || s.mae);
    setPhone(formatarTelefone(c?.telefone || carry?.telefone || ''));
  }
  function close() {
    if (saving) return;
    setSelected(null);
    setEditing(null);
    setTimeout(() => searchRef.current?.focus(), 0);
  }
  function changeRelation(value: string) {
    setRelation(value);
    if (!editing && !carry) {
      setName(
        value === 'Mãe'
          ? selected?.mae || ''
          : value === 'Pai'
            ? selected?.pai || ''
            : '',
      );
      setTimeout(() => {
        if (
          (value === 'Mãe' && selected?.mae) ||
          (value === 'Pai' && selected?.pai)
        )
          phoneRef.current?.focus();
        else nameRef.current?.focus();
      }, 0);
    }
  }
  async function save(another: boolean) {
    if (saving || !selected) return;
    setFormError('');
    if (name.trim().length < 2) {
      setFormError('Informe o nome do responsável.');
      nameRef.current?.focus();
      return;
    }
    let tel;
    try {
      tel = telefoneValido(phone);
    } catch (e) {
      setFormError((e as Error).message);
      phoneRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      const c: Contato = await api<Contato>('/api/contatos', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: requestId.current,
          estudante_id: selected.id,
          responsavel: name,
          parentesco: relation,
          telefone: tel,
          versao: editing?.versao,
        }),
      });
      setContatos((prev) => [c, ...prev.filter((x) => x.id !== c.id)]);
      setCarry(
        another
          ? {
              nome: c.responsavel,
              telefone: c.telefone,
              parentesco: c.parentesco,
            }
          : null,
      );
      setSelected(null);
      setEditing(null);
      setQuery('');
      setNotice(
        editing
          ? 'Contato atualizado.'
          : another
            ? 'Contato salvo. Busque o próximo filho.'
            : 'Contato salvo. Pode chamar a próxima família.',
      );
      setTimeout(() => searchRef.current?.focus(), 0);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function download(formato: string) {
    setExporting(true);
    setFormError('');
    try {
      const r = await fetch(
        '/api/exportar?formato=' +
          formato +
          (turma === 'todas' ? '' : '&turma=' + encodeURIComponent(turma)),
      );
      if (!r.ok) throw Error(((await r.json()) as { error: string }).error);
      const blob = await r.blob(),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = `contatos-${new Date().toISOString().slice(0, 10)}.${formato === 'csv' ? 'csv' : 'vcf'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Arquivo de contatos exportado.');
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }
  useEffect(() => {
    const context = (
      document as unknown as {
        modelContext?: {
          registerTool: (tool: unknown, options: unknown) => Promise<void>;
        };
      }
    ).modelContext;
    if (!context) return;
    const lifecycle = new AbortController();
    Promise.resolve(
      context.registerTool(
        {
          name: 'buscar_estudantes',
          description:
            'Busca estudantes pelo nome e atualiza a busca visível. Não grava contatos.',
          inputSchema: {
            type: 'object',
            properties: { nome: { type: 'string', minLength: 2 } },
            required: ['nome'],
            additionalProperties: false,
          },
          annotations: { readOnlyHint: true, untrustedContentHint: true },
          execute: async (input: { nome: string }) => {
            if (typeof input?.nome !== 'string' || input.nome.trim().length < 2)
              throw Error('Informe ao menos duas letras.');
            setTab('cadastro');
            setQuery(input.nome);
            return estudantes
              .filter((s) =>
                normalizar(s.nome).includes(normalizar(input.nome)),
              )
              .slice(0, 60)
              .map((s) => ({ id: s.id, nome: s.nome, turma: s.turma }));
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => {});
    return () => lifecycle.abort();
  }, [estudantes]);
  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">
            <Users />
          </span>
          <div>
            Contatos<span>COLÉGIO MARIA ANITA</span>
          </div>
        </div>
        <span className="meeting">Escola e família, mais perto.</span>
        <button
          className="btn outline export-top"
          disabled={!contatos.length}
          onClick={() => {
            setFormError('');
            setExportOpen(true);
          }}
        >
          <Download size={17} /> Exportar contatos
        </button>
      </header>
      <main className="workspace">
        <div className="intro">
          <div>
            <p className="eyebrow">ATENDIMENTO NA REUNIÃO</p>
            <h1>Uma conversa. Um contato.</h1>
            <p>Encontre o estudante e registre quem cuida dele.</p>
          </div>
          <span className="intro-icon">
            <GraduationCap size={40} />
          </span>
        </div>
        <div className="metrics">
          <div>
            <Users />
            <strong>{loading ? '—' : estudantes.length}</strong>
            <span>vínculos na lista</span>
          </div>
          <div>
            <CheckCheck />
            <strong>{loading ? '—' : savedStudents.size}</strong>
            <span>com contato</span>
          </div>
          <div>
            <Phone />
            <strong>{loading ? '—' : contatos.length}</strong>
            <span>contatos registrados</span>
          </div>
        </div>
        {error && (
          <div className="error" role="alert">
            {error}{' '}
            <button className="btn outline" onClick={refresh}>
              Tentar novamente
            </button>
          </div>
        )}
        <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
          <TabsList className="view-tabs">
            <TabsTrigger value="cadastro">
              <Plus size={17} /> Cadastro rápido
            </TabsTrigger>
            <TabsTrigger value="contatos">
              <Users size={17} /> Contatos cadastrados
            </TabsTrigger>
          </TabsList>
          <TabsContent value="cadastro">
            <section className="search-card">
              <div className="section-heading">
                <div>
                  <h2>Qual é o nome do estudante?</h2>
                  <p>Busque pelo nome, mesmo sem acentos.</p>
                </div>
                <span className="badge blue">1 de 2 · Estudante</span>
              </div>
              {carry && (
                <div className="carry">
                  <UserRound />
                  <div>
                    <strong>Outro filho de {carry.nome}</strong>
                    <p>
                      O nome, o parentesco e o telefone serão reaproveitados.
                    </p>
                  </div>
                  <button
                    aria-label="Encerrar cadastro da família"
                    onClick={() => setCarry(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
              <div className="searchbox">
                <Search />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && results.length === 1)
                      open(results[0]);
                    if (e.key === 'Escape') setQuery('');
                  }}
                  placeholder="Digite o nome do estudante…"
                  aria-label="Buscar estudante"
                  autoFocus
                  disabled={loading}
                />
                {query ? (
                  <button
                    aria-label="Limpar busca"
                    onClick={() => {
                      setQuery('');
                      searchRef.current?.focus();
                    }}
                  >
                    <X size={18} />
                  </button>
                ) : (
                  <kbd>↵</kbd>
                )}
              </div>
              {loading ? (
                <p role="status">Carregando estudantes e contatos…</p>
              ) : query.trim().length >= 2 ? (
                <div className="results">
                  <p className="result-count">
                    {results.length === 60
                      ? 'Mostrando os primeiros 60. Refine a busca.'
                      : `${results.length} resultado${results.length !== 1 ? 's' : ''}`}{' '}
                    · Confira a turma antes de selecionar
                  </p>
                  {results.length ? (
                    results.map((s) => (
                      <button
                        className="student-row"
                        key={s.id}
                        onClick={() => open(s)}
                      >
                        <span className="avatar">{s.nome.slice(0, 1)}</span>
                        <span className="student-info">
                          <strong>{s.nome}</strong>
                          <small>
                            {s.turma}{' '}
                            <span>· Nasc. {dataBR(s.nascimento)}</span>
                          </small>
                        </span>
                        {savedStudents.has(s.id) && (
                          <span className="badge green">
                            <Check size={13} /> Com contato
                          </span>
                        )}
                        <ArrowRight size={18} />
                      </button>
                    ))
                  ) : (
                    <div className="no-results">
                      Nenhum estudante encontrado. Tente apenas o primeiro nome
                      ou confira a grafia.
                    </div>
                  )}
                </div>
              ) : (
                <div className="steps">
                  <span>
                    <b>1</b> Busque o estudante
                  </span>
                  <ArrowRight />
                  <span>
                    <b>2</b> Informe o contato
                  </span>
                  <ArrowRight />
                  <span>
                    <Check size={16} /> Salve e atenda o próximo
                  </span>
                </div>
              )}
            </section>
            <div className="recent-heading">
              <h2>Últimos contatos</h2>
              <button className="text-btn" onClick={() => setTab('contatos')}>
                Ver todos <ArrowRight size={15} />
              </button>
            </div>
            {!contatos.length ? (
              <div className="empty-state">
                <Phone />
                <h2>Pronto para receber as famílias</h2>
                <p>O primeiro contato cadastrado aparecerá aqui.</p>
              </div>
            ) : (
              <div className="recent-grid">
                {contatos.slice(0, 3).map((c) => (
                  <article className="recent-card" key={c.id}>
                    <div>
                      <span className="badge green">
                        <Check size={13} /> Salvo
                      </span>
                      <button
                        className="icon-btn"
                        aria-label={'Editar contato de ' + c.responsavel}
                        onClick={() => {
                          const s = estudantes.find(
                            (s) => s.id === c.estudante_id,
                          );
                          if (s) open(s, c);
                        }}
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                    <h3>{c.responsavel}</h3>
                    <p>
                      {c.parentesco} de <strong>{c.estudante}</strong>
                    </p>
                    <span className="recent-phone">
                      <Phone size={15} />
                      {formatarTelefone(c.telefone)}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="contatos">
            <section className="search-card">
              <div className="section-heading">
                <div>
                  <h2>Contatos cadastrados</h2>
                  <p>Um registro por estudante e responsável.</p>
                </div>
                <button
                  className="btn outline"
                  onClick={refresh}
                  disabled={loading}
                >
                  <RefreshCw size={16} /> Atualizar
                </button>
              </div>
              <div className="filters">
                <label className="filter-search">
                  <Search size={18} />
                  <input
                    aria-label="Buscar contatos"
                    placeholder="Estudante, responsável ou telefone"
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value);
                      setLimit(30);
                    }}
                  />
                </label>
                <Select
                  value={turma}
                  onValueChange={(v) => {
                    setTurma(v || 'todas');
                    setLimit(30);
                  }}
                >
                  <SelectTrigger
                    className="class-select"
                    aria-label="Filtrar turma"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as turmas</SelectItem>
                    {classes.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estudante / turma</TableHead>
                    <TableHead>Responsável</TableHead>
                    <TableHead>Parentesco</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>
                      <span className="sr-only">Editar</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.slice(0, limit).map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <strong>{c.estudante}</strong>
                        <small className="table-small">{c.turma}</small>
                      </TableCell>
                      <TableCell>{c.responsavel}</TableCell>
                      <TableCell>
                        <span className="badge blue">{c.parentesco}</span>
                      </TableCell>
                      <TableCell className="nowrap">
                        {formatarTelefone(c.telefone)}
                      </TableCell>
                      <TableCell>
                        <button
                          className="icon-btn"
                          aria-label={'Editar ' + c.responsavel}
                          onClick={() => {
                            const s = estudantes.find(
                              (s) => s.id === c.estudante_id,
                            );
                            if (s) open(s, c);
                          }}
                        >
                          <Pencil size={17} />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!shown.length && (
                <div className="no-results">
                  {filter || turma !== 'todas'
                    ? 'Nenhum contato corresponde aos filtros.'
                    : 'Nenhum contato cadastrado ainda.'}
                </div>
              )}
              <div className="table-footer">
                <span>{shown.length} contato(s)</span>
                {shown.length > limit && (
                  <button
                    className="text-btn"
                    onClick={() => setLimit((l) => l + 30)}
                  >
                    Mostrar mais 30
                  </button>
                )}
              </div>
            </section>
          </TabsContent>
        </Tabs>
        <footer>
          Colégio Maria Anita <span>•</span> Cadastro de contatos dos
          responsáveis
        </footer>
      </main>
      <Dialog
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) close();
        }}
      >
        <DialogContent
          className="contact-dialog"
          showCloseButton={false}
          initialFocus={name ? phoneRef : nameRef}
        >
          <div className="section-heading">
            <span className="badge blue">
              {editing ? 'Editar contato' : '2 de 2 · Responsável'}
            </span>
            <button
              className="icon-btn"
              aria-label="Fechar cadastro"
              onClick={close}
              disabled={saving}
            >
              <X size={21} />
            </button>
          </div>
          <DialogTitle className="dialog-title">
            {editing ? 'Atualizar contato' : 'Quem é o responsável?'}
          </DialogTitle>
          <DialogDescription>
            Confirme o nome e informe o telefone com DDD.
          </DialogDescription>
          {selected && (
            <>
              <div className="selected-student">
                <GraduationCap />
                <div>
                  <strong>{selected.nome}</strong>
                  <p>{selected.turma}</p>
                  <small>
                    Nascimento: {dataBR(selected.nascimento)} · CPF:{' '}
                    {selected.cpf.replace(
                      /(\d{3})(\d{3})(\d{3})(\d{2})/,
                      '$1.$2.$3-$4',
                    )}
                  </small>
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save(false);
                }}
              >
                <fieldset disabled={saving}>
                  <legend>Parentesco</legend>
                  <RadioGroup
                    className="relationship"
                    value={relation}
                    onValueChange={(v) => changeRelation(String(v))}
                  >
                    {parentescos.map((p) => (
                      <label
                        className={relation === p ? 'rel active' : 'rel'}
                        key={p}
                      >
                        <RadioGroupItem value={p} />
                        {p}
                      </label>
                    ))}
                  </RadioGroup>
                  <label className="field" htmlFor="responsavel">
                    Nome do responsável
                    <input
                      id="responsavel"
                      ref={nameRef}
                      autoComplete="off"
                      maxLength={160}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nome de quem está na reunião"
                      required
                    />
                  </label>
                  {(relation === 'Mãe'
                    ? selected.mae
                    : relation === 'Pai'
                      ? selected.pai
                      : '') && (
                    <button
                      className="suggestion"
                      type="button"
                      onClick={() => {
                        setName(
                          relation === 'Mãe' ? selected.mae : selected.pai,
                        );
                        phoneRef.current?.focus();
                      }}
                    >
                      Usar nome da planilha:{' '}
                      {relation === 'Mãe' ? selected.mae : selected.pai}
                    </button>
                  )}
                  <label className="field" htmlFor="telefone">
                    Telefone com DDD
                    <input
                      className="phone-input"
                      id="telefone"
                      ref={phoneRef}
                      inputMode="tel"
                      autoComplete="off"
                      value={phone}
                      onChange={(e) =>
                        setPhone(formatarTelefone(e.target.value))
                      }
                      placeholder="(77) 99999-9999"
                      required
                    />
                  </label>
                  <p className="hint">
                    Celular ou telefone fixo. O código do Brasil (+55) é
                    incluído ao salvar.
                  </p>
                </fieldset>
                {formError && (
                  <div role="alert" className="error">
                    {formError}
                  </div>
                )}
                {!editing &&
                  contatos.some((c) => c.estudante_id === selected.id) && (
                    <div className="existing">
                      <strong>Este estudante já tem contato:</strong>
                      {contatos
                        .filter((c) => c.estudante_id === selected.id)
                        .map((c) => (
                          <button
                            type="button"
                            key={c.id}
                            onClick={() => open(selected, c)}
                          >
                            {c.parentesco}: {c.responsavel} ·{' '}
                            {formatarTelefone(c.telefone)} <Pencil size={13} />
                          </button>
                        ))}
                    </div>
                  )}
                <div className="form-actions">
                  <button
                    className="btn primary"
                    type="submit"
                    disabled={saving}
                  >
                    <Check size={18} />
                    {saving
                      ? 'Salvando…'
                      : editing
                        ? 'Salvar alterações'
                        : 'Salvar e próximo'}
                  </button>
                  {!editing && (
                    <button
                      className="btn outline"
                      type="button"
                      disabled={saving}
                      onClick={() => void save(true)}
                    >
                      <Plus size={17} /> Salvar e cadastrar outro filho
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent className="export-dialog">
          <DialogTitle className="dialog-title">
            Leve os contatos para o celular
          </DialogTitle>
          <DialogDescription>
            Exporte todos os contatos ou escolha uma turma.
          </DialogDescription>
          <Select value={turma} onValueChange={(v) => setTurma(v || 'todas')}>
            <SelectTrigger
              className="class-select"
              aria-label="Turma para exportação"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as turmas</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="export-option">
            <Phone size={28} />
            <h3>Agenda do celular (.vcf)</h3>
            <p>
              Inclui responsável, parentesco, estudante e turma. CPF e
              nascimento ficam fora da agenda.
            </p>
            <button
              className="btn primary"
              disabled={exporting}
              onClick={() => download('vcf')}
            >
              <Download size={17} /> Baixar para celular
            </button>
          </div>
          <ol className="instructions">
            <li>Envie o arquivo baixado para o celular.</li>
            <li>Abra o arquivo .vcf e escolha importar contatos.</li>
            <li>
              Se o aparelho perguntar, escolha a conta onde deseja salvar.
            </li>
          </ol>
          <p className="hint">
            Cada vínculo gera um contato. Importar o mesmo arquivo novamente
            pode duplicar contatos no aparelho.
          </p>
          <button
            className="btn outline"
            disabled={exporting}
            onClick={() => download('csv')}
          >
            Baixar planilha CSV com todos os campos
          </button>
          {formError && (
            <div className="error" role="alert">
              {formError}
            </div>
          )}
        </DialogContent>
      </Dialog>
      {notice && (
        <div className="toast" role="status">
          <Check size={20} />
          {notice}
          <button aria-label="Fechar mensagem" onClick={() => setNotice('')}>
            <X size={17} />
          </button>
        </div>
      )}
    </>
  );
}

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle, User, ArrowLeft, Clock, XCircle, AlertTriangle } from 'lucide-react';
import logobranca from '../assets/logobranca.png'; 
import fotoLucas from '../assets/foto-lucas.png';
import fotoYuri from '../assets/foto-yuri.png';

const dataAtual = new Date();
const offsetLocal = dataAtual.getTimezoneOffset() * 60000;
const hojeStr = new Date(dataAtual.getTime() - offsetLocal).toISOString().split('T')[0];

const normalizarTexto = (str) => {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};

const deslocarHora = (horaStr, deltaHoras) => {
  const [h, m] = horaStr.split(':').map(Number);
  let novaHora = (h + deltaHoras + 24) % 24;
  return `${String(novaHora).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const AgendamentoPublico = () => {
  const [step, setStep] = useState(1);
  const [servicosApi, setServicosApi] = useState([]);
  const [config, setConfig] = useState({
    barberOneName: 'Lucas',
    barberTwoName: 'Yuri',
    barberThreeName: 'Ruan',
    ruanAtivo: 'true'
  });

  const [horariosLivres, setHorariosLivres] = useState([]);
  const [loadingHorarios, setLoadingHorarios] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);

  // Estados para o fluxo de Cancelamento Público
  const [modoCancelamento, setModoCancelamento] = useState(false);
  const [cancelNome, setCancelNome] = useState('');
  const [cancelData, setCancelData] = useState(hojeStr);
  const [cancelEtapa, setCancelEtapa] = useState(1); // 1 = form nome/data, 2 = escolha horário
  const [agendamentoEncontrado, setAgendamentoEncontrado] = useState(null);
  const [opcoesHorariosCancel, setOpcoesHorariosCancel] = useState([]);
  const [buscandoCancel, setBuscandoCancel] = useState(false);
  const [erroCancel, setErroCancel] = useState('');

  const [formData, setFormData] = useState({
    barbeiroKey: '', // 'lucas', 'yuri' ou 'ruan'
    barbeiroNome: '',
    cliente_nome: '',
    cliente_telefone: '',
    servicoObj: null, 
    data: hojeStr,
    hora: '',
    forma_pagamento: 'Dinheiro'
  });

  // Carrega configurações (nomes e status do Ruan) e serviços do banco
  useEffect(() => {
    const carregarDadosIniciais = async () => {
      try {
        const [resConfig, resServicos] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/configuracoes`),
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/servicos`)
        ]);

        if (resConfig.ok) {
          const dataCfg = await resConfig.json();
          setConfig(prev => ({ ...prev, ...dataCfg }));
        }
        if (resServicos.ok) {
          const dataSrv = await resServicos.json();
          setServicosApi(Array.isArray(dataSrv) ? dataSrv : []);
        }
      } catch (e) {
        console.error('Erro ao carregar dados iniciais:', e);
      }
    };

    carregarDadosIniciais();

    const agendamentoSalvo = localStorage.getItem('meuAgendamentoBM');
    if (agendamentoSalvo) {
      try {
        const parsed = JSON.parse(agendamentoSalvo);
        if (parsed.data && parsed.data >= hojeStr) {
          setFormData(parsed);
          setSucesso(true);
        } else {
          localStorage.removeItem('meuAgendamentoBM');
        }
      } catch (e) {
        localStorage.removeItem('meuAgendamentoBM');
      }
    }
  }, []);

  // Busca horários quando chega no Passo 3 (Data e Hora)
  useEffect(() => {
    if (step === 3 && formData.data && formData.barbeiroKey) {
      buscarHorarios();
    }
  }, [step, formData.data, formData.barbeiroKey]);

  const getEndpointPorKey = (key) => {
    if (key === 'yuri') return 'agendamentos-yuri';
    if (key === 'ruan') return 'agendamentos-ruan';
    return 'agendamentos';
  };

  const buscarHorarios = async () => {
    setLoadingHorarios(true);
    setFormData(prev => ({ ...prev, hora: '' })); 
    try {
      const endpoint = getEndpointPorKey(formData.barbeiroKey);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${endpoint}/disponibilidade?data=${formData.data}`);
      if (response.ok) {
        const data = await response.json();
        setHorariosLivres(Array.isArray(data?.livres) ? data.livres : []);
      } else {
        setHorariosLivres([]);
      }
    } catch (error) {
      console.error('Erro ao buscar horários:', error);
      setHorariosLivres([]);
    } finally {
      setLoadingHorarios(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (salvando) return; 

    const telLimpo = (formData.cliente_telefone || '').replace(/\D/g, '');
    if (telLimpo.length < 10) {
      alert('Por favor, informe um número de telefone ou WhatsApp válido com o DDD.');
      return;
    }

    setSalvando(true);
    try {
      const endpoint = getEndpointPorKey(formData.barbeiroKey);
      const payload = {
        cliente_nome: formData.cliente_nome,
        cliente_telefone: formData.cliente_telefone,
        servico: formData.servicoObj?.nome || '',
        preco: formData.servicoObj?.preco || 0,
        data: formData.data,
        hora: formData.hora,
        forma_pagamento: formData.forma_pagamento,
        status: 'Pendente' 
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        localStorage.setItem('meuAgendamentoBM', JSON.stringify(formData));
        setSucesso(true);
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'Ops! Alguém acabou de reservar esse horário ou ocorreu um erro. Por favor, escolha outro.');
        setStep(3);
        buscarHorarios();
      }
    } catch (error) {
      alert('Erro de conexão ao agendar. Verifique sua internet e tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const handleNovoAgendamento = () => {
    localStorage.removeItem('meuAgendamentoBM');
    setFormData({
      barbeiroKey: '',
      barbeiroNome: '',
      cliente_nome: '',
      cliente_telefone: '',
      servicoObj: null,
      data: hojeStr,
      hora: '',
      forma_pagamento: 'Dinheiro'
    });
    setSucesso(false);
    setStep(1);
  };

  // --- LÓGICA DE CANCELAMENTO PÚBLICO ---
  const handleBuscarParaCancelar = async (e) => {
    e.preventDefault();
    setErroCancel('');
    setBuscandoCancel(true);

    try {
      const nomeBusca = normalizarTexto(cancelNome);
      if (!nomeBusca) {
        setErroCancel('Digite o nome utilizado no agendamento.');
        setBuscandoCancel(false);
        return;
      }

      const endpoints = [
        { key: 'lucas', url: 'agendamentos' },
        { key: 'yuri', url: 'agendamentos-yuri' },
        ...(config.ruanAtivo === 'true' ? [{ key: 'ruan', url: 'agendamentos-ruan' }] : [])
      ];

      const respostas = await Promise.all(
        endpoints.map(ep =>
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${ep.url}`)
            .then(r => (r.ok ? r.json() : []))
            .then(lista => lista.map(item => ({ ...item, _endpoint: ep.url })))
            .catch(() => [])
        )
      );

      const todos = respostas.flat();
      const match = todos.find(
        a =>
          a.data === cancelData &&
          a.status !== 'Bloqueado' &&
          a.status !== 'Cancelado' &&
          normalizarTexto(a.cliente_nome) === nomeBusca
      );

      if (!match) {
        setErroCancel('Nenhum agendamento encontrado com esse nome nesta data. Verifique a grafia e a data.');
        setBuscandoCancel(false);
        return;
      }

      const horaCerta = match.hora.substring(0, 5);
      const candidatos = [
        deslocarHora(horaCerta, -2),
        deslocarHora(horaCerta, -1),
        horaCerta,
        deslocarHora(horaCerta, 1),
        deslocarHora(horaCerta, 2)
      ];

      // Remove duplicatas e embaralha as opções
      const opcoesUnicas = Array.from(new Set(candidatos)).sort(() => Math.random() - 0.5);

      setAgendamentoEncontrado(match);
      setOpcoesHorariosCancel(opcoesUnicas);
      setCancelEtapa(2);
    } catch (err) {
      setErroCancel('Erro de conexão ao consultar agendamentos.');
    } finally {
      setBuscandoCancel(false);
    }
  };

  const handleConfirmarHoraCancelamento = async (horaEscolhida) => {
    if (!agendamentoEncontrado) return;
    const horaReal = agendamentoEncontrado.hora.substring(0, 5);

    if (horaEscolhida !== horaReal) {
      setErroCancel('Horário incorreto! Revise com atenção, pois não existe um agendamento com esse nome nesse horário.');
      return;
    }

    setBuscandoCancel(true);
    setErroCancel('');
    try {
      const baseUrl = `${import.meta.env.VITE_API_BASE_URL}/api/${agendamentoEncontrado._endpoint}`;
      const res = await fetch(`${baseUrl}/${agendamentoEncontrado.id}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        // Verifica se havia um bloco de continuação (1h) logo 30min depois e remove também
        const [h, m] = horaReal.split(':').map(Number);
        const minSeguinte = h * 60 + m + 30;
        const horaSeguinte = `${String(Math.floor(minSeguinte / 60)).padStart(2, '0')}:${String(minSeguinte % 60).padStart(2, '0')}`;

        const resLista = await fetch(baseUrl);
        if (resLista.ok) {
          const listaAtual = await resLista.json();
          const continuacao = listaAtual.find(
            item =>
              item.data === agendamentoEncontrado.data &&
              item.hora.substring(0, 5) === horaSeguinte &&
              item.observacoes === 'Bloqueio automático de 1 hora'
          );
          if (continuacao) {
            await fetch(`${baseUrl}/${continuacao.id}`, { method: 'DELETE' });
          }
        }

        localStorage.removeItem('meuAgendamentoBM');
        alert('Agendamento cancelado com sucesso!');
        setModoCancelamento(false);
        setCancelEtapa(1);
        setCancelNome('');
        setAgendamentoEncontrado(null);
      } else {
        setErroCancel('Não foi possível cancelar o agendamento. Tente novamente.');
      }
    } catch (err) {
      setErroCancel('Erro de conexão ao cancelar.');
    } finally {
      setBuscandoCancel(false);
    }
  };

  // --- FILTRAGEM DE SERVIÇOS POR PROFISSIONAL E SEPARAÇÃO ÚNICOS vs COMBOS ---
  const categoriaSelecionada = formData.barbeiroKey === 'ruan' ? 'iniciante' : 'padrao';
  const servicosDoProfissional = servicosApi.filter(
    s => (s.categoria || 'padrao') === categoriaSelecionada
  );

  const isComboOuPacote = (nome) => {
    const n = (nome || '').toLowerCase();
    return n.includes('combo') || n.includes('+');
  };

  const servicosUnicos = servicosDoProfissional.filter(s => !isComboOuPacote(s.nome));
  const servicosCombos = servicosDoProfissional.filter(s => isComboOuPacote(s.nome));

  // --- FILTRO DE HORÁRIOS PARA SERVIÇOS DE 1 HORA ---
  let horariosFiltrados = Array.isArray(horariosLivres) ? horariosLivres : [];
  let isServicoLongo = false;

  if (formData.servicoObj && horariosFiltrados.length > 0) {
    const sLower = (formData.servicoObj.nome || '').toLowerCase();
    isServicoLongo =
      Number(formData.servicoObj.duracao) === 60 ||
      sLower.includes('corte + barba') ||
      sLower.includes('combo') ||
      sLower.includes('luzes');

    if (isServicoLongo) {
      horariosFiltrados = horariosFiltrados.filter(hora => {
        if (!hora || typeof hora !== 'string') return false;
        let [h, m] = hora.split(':').map(Number);
        m += 30;
        if (m >= 60) { m -= 60; h += 1; }
        let proximaHora = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        return horariosLivres.includes(proximaHora);
      });
    }
  }

  // TELA DE SUCESSO
  if (sucesso) {
    return (
      <div translate="no" className="notranslate min-h-screen flex items-center justify-center relative p-4 bg-neutral-950">
        <img src="/fundologin.png" className="absolute inset-0 w-full h-full object-cover z-0 opacity-40" alt="Fundo" />
        <Card className="max-w-md w-full text-center py-12 shadow-2xl z-10 bg-neutral-900/90 border-0 backdrop-blur-md rounded-md animate-in zoom-in duration-300">
          <CheckCircle className="h-20 w-20 text-[#DEAE60] mx-auto mb-6 drop-shadow-lg" />
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">Agendamento Confirmado!</h2>
          <p className="text-neutral-400 mb-6 px-4">
            Sua vaga está garantida. Te esperamos no dia <strong className="text-white">{(formData.data || '').split('-').reverse().join('/')}</strong> às <strong className="text-white">{formData.hora}</strong> com o profissional <strong className="text-white">{formData.barbeiroNome || formData.barbeiro}</strong>.
          </p>
          <div className="space-y-3 px-6">
            <Button onClick={handleNovoAgendamento} className="w-full bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-bold rounded-md uppercase tracking-widest text-xs h-12">
              Fazer outro agendamento
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setSucesso(false);
                setModoCancelamento(true);
                setCancelEtapa(1);
                setCancelNome(formData.cliente_nome || '');
                setCancelData(formData.data || hojeStr);
              }}
              className="w-full text-red-400 hover:text-red-300 hover:bg-red-950/30 font-bold uppercase tracking-widest text-xs h-10"
            >
              Cancelar um Agendamento
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const renderCardServico = (s) => {
    const longo =
      Number(s.duracao) === 60 ||
      s.nome.toLowerCase().includes('corte + barba') ||
      s.nome.toLowerCase().includes('combo') ||
      s.nome.toLowerCase().includes('luzes');

    return (
      <button
        key={s.id || s.nome}
        onClick={() => { setFormData({ ...formData, servicoObj: s, hora: '' }); setStep(3); }}
        className={`p-4 rounded-md border-0 text-left transition-all ${
          formData.servicoObj?.nome === s.nome
            ? 'bg-[#DEAE60] text-neutral-950 scale-[1.02] shadow-md'
            : 'bg-neutral-950/50 text-white hover:bg-neutral-800'
        }`}
      >
        <div className="font-bold text-sm mb-1 leading-tight">{s.nome}</div>
        <div className="flex justify-between items-center mt-2">
          <span className={`text-xs font-black ${formData.servicoObj?.nome === s.nome ? 'text-neutral-900' : 'text-[#DEAE60]'}`}>
            R$ {(Number(s.preco) || 0).toFixed(2).replace('.', ',')}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-widest flex items-center ${formData.servicoObj?.nome === s.nome ? 'text-neutral-800' : 'text-neutral-500'}`}>
            <Clock className="h-3 w-3 mr-1" />{longo ? '1 Hora' : '30 Min'}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div translate="no" className="notranslate min-h-screen flex flex-col relative bg-neutral-950 overflow-x-hidden">
      <img src="/fundologin.png" alt="Fundo" className="fixed inset-0 w-full h-full object-cover z-0 opacity-40" />
      <div className="fixed inset-0 bg-neutral-950/60 backdrop-blur-[2px] z-10" />
      
      <main className="flex-1 flex flex-col items-center p-4 py-8 z-20 relative w-full max-w-2xl mx-auto">
        
        {/* CABEÇALHO DA BARBEARIA */}
        <div className="w-full text-center mb-6">
          <img src={logobranca} alt="Beleza Masculina" className="h-24 w-auto mx-auto mb-2 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
          <h1 className="text-xl font-black text-white uppercase tracking-tighter leading-tight">
            Beleza Masculina
          </h1>
          <p className="text-[#DEAE60] font-bold text-xs uppercase tracking-widest mt-1">Agendamento Online</p>
        </div>

        {/* FLUXO DE CANCELAMENTO PÚBLICO */}
        {modoCancelamento ? (
          <Card className="w-full shadow-2xl bg-neutral-900/90 border-0 backdrop-blur-md rounded-md overflow-hidden">
            <div className="bg-neutral-950/50 p-4 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (cancelEtapa === 2) {
                      setCancelEtapa(1);
                      setErroCancel('');
                    } else {
                      setModoCancelamento(false);
                      setErroCancel('');
                    }
                  }}
                  className="h-8 w-8 text-neutral-400 hover:text-white hover:bg-white/10 rounded-md"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-bold text-red-400 uppercase tracking-widest">
                  Cancelar Agendamento
                </span>
              </div>
              <span className="text-neutral-500 font-black text-xs">{cancelEtapa} / 2</span>
            </div>

            <CardContent className="p-6">
              {erroCancel && (
                <div className="mb-4 p-3 rounded-md bg-red-950/50 border border-red-900/60 text-red-300 text-xs font-bold flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                  <span>{erroCancel}</span>
                </div>
              )}

              {cancelEtapa === 1 ? (
                <form onSubmit={handleBuscarParaCancelar} className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest ml-1">
                      Nome em que está o agendamento
                    </Label>
                    <Input
                      required
                      placeholder="Digite seu nome completo"
                      value={cancelNome}
                      onChange={e => setCancelNome(e.target.value)}
                      className="bg-neutral-950 border-0 rounded-md text-white h-12 focus-visible:ring-1 focus-visible:ring-[#DEAE60]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest ml-1">
                      Data do agendamento
                    </Label>
                    <Input
                      type="date"
                      required
                      value={cancelData}
                      onChange={e => setCancelData(e.target.value)}
                      className="bg-neutral-950 border-0 rounded-md text-white h-12 px-4 font-bold focus-visible:ring-1 focus-visible:ring-[#DEAE60] w-full"
                      style={{ colorScheme: 'dark' }}
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={buscandoCancel}
                    className="w-full bg-red-600 hover:bg-red-500 text-white rounded-md h-12 text-xs font-black uppercase tracking-widest mt-2"
                  >
                    {buscandoCancel ? 'Verificando...' : 'Confirmar Cancelamento'}
                  </Button>
                </form>
              ) : (
                <div className="space-y-5">
                  <div className="text-center">
                    <p className="text-white font-bold text-sm">Confirme o horário do seu agendamento</p>
                    <p className="text-neutral-400 text-xs mt-1">
                      Por segurança, selecione abaixo o horário exato marcado para <strong className="text-white">{cancelNome}</strong> no dia <strong className="text-white">{cancelData.split('-').reverse().join('/')}</strong>:
                    </p>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {opcoesHorariosCancel.map(hora => (
                      <button
                        key={hora}
                        type="button"
                        disabled={buscandoCancel}
                        onClick={() => handleConfirmarHoraCancelamento(hora)}
                        className="p-3 rounded-md text-sm font-black transition-all bg-neutral-950 text-white hover:bg-red-600 hover:text-white shadow-sm"
                      >
                        {hora}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          /* FLUXO NORMAL DE AGENDAMENTO */
          <Card className="w-full shadow-2xl bg-neutral-900/90 border-0 backdrop-blur-md rounded-md overflow-hidden">
            
            {/* INDICADOR DE PASSOS */}
            <div className="bg-neutral-950/50 p-4 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <Button variant="ghost" size="icon" onClick={() => setStep(step - 1)} className="h-8 w-8 text-neutral-400 hover:text-white hover:bg-white/10 rounded-md">
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                )}
                <span className="text-xs font-bold text-white uppercase tracking-widest">
                  {step === 1 && 'Passo 1: Profissional'}
                  {step === 2 && 'Passo 2: Serviço'}
                  {step === 3 && 'Passo 3: Data e Hora'}
                  {step === 4 && 'Passo 4: Seus Dados'}
                </span>
              </div>
              <span className="text-[#DEAE60] font-black text-sm">{step} / 4</span>
            </div>

            <CardContent className="p-4 sm:p-6 min-h-[400px]">
              
              {/* PASSO 1: ESCOLHER PROFISSIONAL PRIMEIRO */}
              {step === 1 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                  <Label className="text-neutral-400 font-bold uppercase tracking-widest text-[10px] block mb-4 text-center">Quem vai te atender?</Label>
                  <div className={`grid ${config.ruanAtivo === 'true' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'} gap-4`}>
                    
                    {/* BARBEIRO 1 (LUCAS) */}
                    <button
                      onClick={() => {
                        setFormData({ ...formData, barbeiroKey: 'lucas', barbeiroNome: config.barberOneName, servicoObj: null, hora: '' });
                        setStep(2);
                      }}
                      className={`p-6 rounded-md border-0 text-center transition-all flex flex-col items-center justify-center ${
                        formData.barbeiroKey === 'lucas' ? 'bg-[#DEAE60] text-neutral-950 scale-[1.02] shadow-xl' : 'bg-neutral-950/50 text-neutral-300 hover:bg-neutral-800'
                      }`}
                    >
                      <div className="relative w-20 h-20 bg-neutral-900 rounded-full mb-3 flex items-center justify-center overflow-hidden border border-neutral-700">
                        <User className="absolute h-8 w-8 text-neutral-600" />
                        <img 
                          src={fotoLucas} 
                          alt={config.barberOneName} 
                          className="absolute inset-0 w-full h-full object-cover z-10 bg-neutral-900" 
                          onError={(e) => { e.target.style.display = 'none'; }} 
                        />
                      </div>
                      <span className="font-black text-lg uppercase tracking-tight">{config.barberOneName}</span>
                      <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${formData.barbeiroKey === 'lucas' ? 'text-neutral-800' : 'text-[#DEAE60]'}`}>Barbeiro</span>
                    </button>

                    {/* BARBEIRO 2 (YURI) */}
                    <button
                      onClick={() => {
                        setFormData({ ...formData, barbeiroKey: 'yuri', barbeiroNome: config.barberTwoName, servicoObj: null, hora: '' });
                        setStep(2);
                      }}
                      className={`p-6 rounded-md border-0 text-center transition-all flex flex-col items-center justify-center ${
                        formData.barbeiroKey === 'yuri' ? 'bg-[#DEAE60] text-neutral-950 scale-[1.02] shadow-xl' : 'bg-neutral-950/50 text-neutral-300 hover:bg-neutral-800'
                      }`}
                    >
                      <div className="relative w-20 h-20 bg-neutral-900 rounded-full mb-3 flex items-center justify-center overflow-hidden border border-neutral-700">
                        <User className="absolute h-8 w-8 text-neutral-600" />
                        <img 
                          src={fotoYuri} 
                          alt={config.barberTwoName} 
                          className="absolute inset-0 w-full h-full object-cover z-10 bg-neutral-900" 
                          onError={(e) => { e.target.style.display = 'none'; }} 
                        />
                      </div>
                      <span className="font-black text-lg uppercase tracking-tight">{config.barberTwoName}</span>
                      <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${formData.barbeiroKey === 'yuri' ? 'text-neutral-800' : 'text-[#DEAE60]'}`}>Barbeiro</span>
                    </button>

                    {/* BARBEIRO 3 (RUAN - INICIANTE, CONDICIONAL) */}
                    {config.ruanAtivo === 'true' && (
                      <button
                        onClick={() => {
                          setFormData({ ...formData, barbeiroKey: 'ruan', barbeiroNome: config.barberThreeName, servicoObj: null, hora: '' });
                          setStep(2);
                        }}
                        className={`p-6 rounded-md border-0 text-center transition-all flex flex-col items-center justify-center ${
                          formData.barbeiroKey === 'ruan' ? 'bg-[#DEAE60] text-neutral-950 scale-[1.02] shadow-xl' : 'bg-neutral-950/50 text-neutral-300 hover:bg-neutral-800'
                        }`}
                      >
                        <div className="relative w-20 h-20 bg-neutral-900 rounded-full mb-3 flex items-center justify-center overflow-hidden border border-neutral-700">
                          <User className="h-9 w-9 text-[#DEAE60]" />
                        </div>
                        <span className="font-black text-lg uppercase tracking-tight">{config.barberThreeName}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${formData.barbeiroKey === 'ruan' ? 'text-neutral-800' : 'text-emerald-400'}`}>Barbeiro Iniciante</span>
                      </button>
                    )}

                  </div>
                </div>
              )}

              {/* PASSO 2: ESCOLHER SERVIÇO (ÚNICOS EM CIMA, COMBOS EMBAIXO) */}
              {step === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 max-h-[60vh] overflow-y-auto pr-1 pb-2">
                  <div>
                    <Label className="text-neutral-400 font-bold uppercase tracking-widest text-[10px] block mb-3">
                      Serviços Únicos ({formData.barbeiroNome})
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {servicosUnicos.map(renderCardServico)}
                    </div>
                  </div>

                  {servicosCombos.length > 0 && (
                    <div className="pt-4 border-t border-neutral-800">
                      <Label className="text-[#DEAE60] font-bold uppercase tracking-widest text-[10px] block mb-3">
                        Combos e Pacotes
                      </Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {servicosCombos.map(renderCardServico)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PASSO 3: DATA E HORA */}
              {step === 3 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 flex flex-col h-full">
                  <div>
                    <Label className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest ml-1 mb-2 block">Escolha o Dia</Label>
                    <Input 
                      type="date" 
                      min={hojeStr} 
                      value={formData.data} 
                      onChange={e => setFormData({...formData, data: e.target.value})} 
                      className="bg-neutral-950 border-0 rounded-md text-white h-14 px-4 font-bold text-lg focus-visible:ring-1 focus-visible:ring-[#DEAE60] w-full" 
                      style={{ colorScheme: 'dark' }} 
                    />
                  </div>
                  
                  <div className="flex-1">
                    <Label className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest ml-1 mb-3 flex items-center justify-between">
                      <span>Horários Disponíveis</span>
                      {isServicoLongo && <span className="text-[#DEAE60]">Requer 1h livre</span>}
                    </Label>
                    
                    {loadingHorarios ? (
                      <div className="text-xs text-[#DEAE60] animate-pulse font-bold uppercase tracking-widest bg-neutral-950 p-6 rounded-md text-center border-0">Buscando agenda...</div>
                    ) : horariosFiltrados.length > 0 ? (
                      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[40vh] overflow-y-auto pr-2 pb-2">
                        {horariosFiltrados.map(h => (
                          <button
                            key={h} type="button"
                            onClick={() => { setFormData({...formData, hora: h}); setStep(4); }}
                            className="p-3 rounded-md text-sm font-black transition-all bg-neutral-950 text-white border-0 hover:bg-[#DEAE60] hover:text-neutral-950 shadow-sm"
                          >
                            {h}
                          </button>
                        ))}
                      </div>
                    ) : horariosLivres.length > 0 ? (
                      <div className="text-xs text-[#DEAE60] bg-neutral-950 p-4 rounded-md border-0 text-center font-bold uppercase tracking-widest leading-relaxed">
                        Não há blocos de 1 hora inteira disponíveis hoje.<br/>Selecione outra data.
                      </div>
                    ) : (
                      <div className="text-xs text-red-400 bg-red-950/30 p-4 rounded-md border-0 text-center font-bold uppercase tracking-widest leading-relaxed">
                        Nenhum horário livre para este dia.<br/>Selecione outra data.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PASSO 4: DADOS E CONFIRMAÇÃO */}
              {step === 4 && (
                <form onSubmit={handleSubmit} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
                  <div className="bg-[#DEAE60]/10 border border-[#DEAE60]/20 p-4 rounded-md mb-6">
                    <p className="text-[10px] text-[#DEAE60] font-bold uppercase tracking-widest mb-1">Resumo do Agendamento</p>
                    <p className="text-white font-bold text-sm">{formData.servicoObj?.nome}</p>
                    <p className="text-neutral-400 text-xs mt-1">
                      Dia <strong className="text-white">{(formData.data || '').split('-').reverse().join('/')}</strong> às <strong className="text-white">{formData.hora}</strong> com <strong className="text-white">{formData.barbeiroNome}</strong>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest ml-1">Seu Nome</Label>
                    <Input 
                      required 
                      placeholder="Nome Completo" 
                      value={formData.cliente_nome} 
                      onChange={e => setFormData({...formData, cliente_nome: e.target.value})} 
                      className="bg-neutral-950 border-0 rounded-md text-white h-12 focus-visible:ring-1 focus-visible:ring-[#DEAE60]" 
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest ml-1">Telefone (WhatsApp)</Label>
                    <Input 
                      required 
                      type="tel"
                      placeholder="(00) 00000-0000" 
                      value={formData.cliente_telefone} 
                      onChange={e => setFormData({...formData, cliente_telefone: e.target.value})} 
                      className="bg-neutral-950 border-0 rounded-md text-white h-12 focus-visible:ring-1 focus-visible:ring-[#DEAE60]" 
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest ml-1">Como deseja pagar?</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Dinheiro', 'Pix', 'Cartão de Débito', 'Cartão de Crédito'].map(forma => (
                        <button 
                          key={forma}
                          type="button" 
                          onClick={() => setFormData({...formData, forma_pagamento: forma})}
                          className={`p-3 rounded-md text-xs font-bold transition-all border ${
                            formData.forma_pagamento === forma
                              ? 'bg-[#DEAE60] text-neutral-950 border-[#DEAE60] shadow-md'
                              : 'bg-neutral-950/50 text-neutral-400 border-neutral-800 hover:text-white hover:bg-neutral-800'
                          }`}
                        >
                          {forma}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    disabled={salvando || !formData.cliente_nome || (formData.cliente_telefone || '').replace(/\D/g, '').length < 10} 
                    className="w-full bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 rounded-md h-14 text-sm font-black shadow-xl mt-4 uppercase tracking-widest"
                  >
                    {salvando ? 'Confirmando...' : 'Confirmar Agendamento'}
                  </Button>
                </form>
              )}

            </CardContent>
          </Card>
        )}

        {/* BOTÃO DE CANCELAMENTO AO FINAL DA TELA */}
        {!modoCancelamento && (
          <div className="w-full mt-6 text-center">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setModoCancelamento(true);
                setCancelEtapa(1);
                setErroCancel('');
              }}
              className="text-neutral-400 hover:text-red-400 hover:bg-neutral-900/60 text-xs font-bold uppercase tracking-widest gap-2"
            >
              <XCircle className="h-4 w-4 text-red-400" />
              Cancelar um Agendamento
            </Button>
          </div>
        )}

      </main>
    </div>
  );
};

export default AgendamentoPublico;

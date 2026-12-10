import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import {
  Plus,
  Edit,
  Trash2,
  Clock,
  CheckCircle,
  AlertCircle,
  CalendarDays,
  User,
  Phone,
  Lock,
  Unlock,
  Power,
  Pencil
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const Agenda = ({ user }) => {
  const isYuri = user?.role === 'yuri';
  const [agendamentos, setAgendamentos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [servicosApi, setServicosApi] = useState([]);
  const [diasLiberados, setDiasLiberados] = useState([]);
  const [filteredClientes, setFilteredClientes] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [config, setConfig] = useState({
    barberOneName: 'Lucas',
    barberTwoName: 'Yuri',
    barberThreeName: 'Ruan',
    ruanAtivo: 'true'
  });

  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [liberarDialogOpen, setLiberarDialogOpen] = useState(false);
  const [editingAgendamento, setEditingAgendamento] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [formData, setFormData] = useState({
    cliente_nome: '',
    cliente_telefone: '',
    servico: '',
    data: format(new Date(), 'yyyy-MM-dd'),
    hora: '',
    status: 'Pendente',
    preco: '',
    forma_pagamento: 'Dinheiro',
    observacoes: '',
    barber: isYuri ? 'yuri' : 'lucas'
  });

  const [blockData, setBlockData] = useState({
    barber: isYuri ? 'yuri' : 'todos',
    data_inicio: format(new Date(), 'yyyy-MM-dd'),
    data_fim: format(new Date(), 'yyyy-MM-dd'),
    hora_inicio: '12:00',
    hora_fim: '14:00',
    intervalo: '30'
  });

  const [liberarData, setLiberarData] = useState({
    barbeiro: 'todos',
    data: format(new Date(), 'yyyy-MM-dd'),
    hora_inicio: '09:00',
    hora_fim: '14:00',
    intervalo: '30'
  });

  const formasPagamento = ['Pix', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito'];

  useEffect(() => {
    fetchConfig();
    fetchServicos();
    fetchAgendamentos();
    fetchClientes();
    fetchDiasLiberados();
  }, []);

  const fetchDiasLiberados = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/dias-liberados`);
      if (res.ok) {
        const data = await res.json();
        setDiasLiberados(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Erro ao buscar dias liberados:', e);
    }
  };

  const fetchConfig = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/configuracoes`);
      if (res.ok) {
        const data = await res.json();
        setConfig(prev => ({ ...prev, ...data }));
      }
    } catch (e) {
      console.error('Erro ao buscar configurações:', e);
    }
  };

  const fetchServicos = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/servicos`);
      if (res.ok) {
        const data = await res.json();
        setServicosApi(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Erro ao buscar serviços:', e);
    }
  };

  const fetchClientes = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/clientes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setClientes(data);
      }
    } catch (error) {
      console.error('Erro ao buscar clientes:', error);
    }
  };

  const fetchAgendamentos = async () => {
    try {
      const token = localStorage.getItem('token');
      const requests = [];

      if (!isYuri) {
        requests.push(
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/agendamentos`, {
            headers: { 'Authorization': `Bearer ${token}` },
          })
            .then(res => (res.ok ? res.json() : []))
            .then(data => data.map(a => ({ ...a, barber: 'lucas' })))
        );

        requests.push(
          fetch(`${import.meta.env.VITE_API_BASE_URL}/api/agendamentos-ruan`, {
            headers: { 'Authorization': `Bearer ${token}` },
          })
            .then(res => (res.ok ? res.json() : []))
            .then(data => data.map(a => ({ ...a, barber: 'ruan' })))
        );
      }

      requests.push(
        fetch(`${import.meta.env.VITE_API_BASE_URL}/api/agendamentos-yuri`, {
          headers: { 'Authorization': `Bearer ${token}` },
        })
          .then(res => (res.ok ? res.json() : []))
          .then(data => data.map(a => ({ ...a, barber: 'yuri' })))
      );

      const results = await Promise.all(requests);
      setAgendamentos(results.flat());
    } catch (error) {
      console.error('Erro ao carregar agendamentos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLiberarSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/dias-liberados`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(liberarData)
      });

      if (res.ok) {
        alert('Dia/horários liberados com sucesso para a agenda e link público!');
        fetchDiasLiberados();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao liberar horários.');
      }
    } catch (e) {
      alert('Erro de conexão ao liberar horários.');
    }
  };

  const handleRemoverLiberacao = async (id) => {
    if (!confirm('Remover esta liberação especial?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/dias-liberados/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchDiasLiberados();
    } catch (e) {
      alert('Erro ao remover liberação.');
    }
  };

  const handleToggleRuan = async () => {
    const novoValor = config.ruanAtivo === 'true' ? 'false' : 'true';
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/configuracoes/ruanAtivo`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ valor: novoValor })
      });
      if (res.ok) {
        setConfig(prev => ({ ...prev, ruanAtivo: novoValor }));
      }
    } catch (e) {
      alert('Erro ao alterar status da agenda.');
    }
  };

  const handleRenameBarber = async (chaveConfig, nomeAtual) => {
    const novoNome = prompt('Digite o novo nome para este profissional:', nomeAtual);
    if (!novoNome || !novoNome.trim() || novoNome.trim() === nomeAtual) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/configuracoes/${chaveConfig}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ valor: novoNome.trim() })
      });
      if (res.ok) {
        setConfig(prev => ({ ...prev, [chaveConfig]: novoNome.trim() }));
      }
    } catch (e) {
      alert('Erro ao renomear profissional.');
    }
  };

  const servicosDisponiveisModal = servicosApi.filter(s => {
    if (formData.barber === 'ruan') return s.categoria === 'iniciante';
    return (s.categoria || 'padrao') === 'padrao';
  });

  const handleNameChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, cliente_nome: value });

    if (value.length > 0) {
      const limparTexto = (str) =>
        str ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() : '';

      const termoBusca = limparTexto(value);
      const filtered = clientes.filter(c => {
        const nomeClienteLimpo = limparTexto(c.nome);
        const matchNome = nomeClienteLimpo.includes(termoBusca);
        const telefoneLimpo = c.telefone ? c.telefone.replace(/\D/g, '') : '';
        const termoTelefoneLimpo = value.replace(/\D/g, '');
        const matchTelefone = termoTelefoneLimpo.length > 0 && telefoneLimpo.includes(termoTelefoneLimpo);
        return matchNome || matchTelefone;
      });

      setFilteredClientes(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectClient = (cliente) => {
    setFormData({
      ...formData,
      cliente_nome: cliente.nome,
      cliente_telefone: cliente.telefone || ''
    });
    setShowSuggestions(false);
  };

  const handleServicoChange = (nomeServico) => {
    const encontrado = servicosDisponiveisModal.find(s => s.nome === nomeServico);
    const precoSugerido = encontrado ? Number(encontrado.preco) : 0;
    setFormData({
      ...formData,
      servico: nomeServico,
      preco: precoSugerido.toFixed(2).replace('.', ',')
    });
  };

  const getBaseUrlPorBarber = (barberKey) => {
    if (barberKey === 'yuri') return `${import.meta.env.VITE_API_BASE_URL}/api/agendamentos-yuri`;
    if (barberKey === 'ruan') return `${import.meta.env.VITE_API_BASE_URL}/api/agendamentos-ruan`;
    return `${import.meta.env.VITE_API_BASE_URL}/api/agendamentos`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem('token');
      const baseUrl = getBaseUrlPorBarber(formData.barber);
      const url = editingAgendamento ? `${baseUrl}/${editingAgendamento.id}` : baseUrl;
      const method = editingAgendamento ? 'PUT' : 'POST';

      let precoEmCentavos = null;
      if (formData.preco) {
        const stringLimpa = formData.preco.toString().replace(/[^\d.,]/g, '');
        const valorFloat = parseFloat(stringLimpa.replace(',', '.'));
        if (!isNaN(valorFloat)) {
          precoEmCentavos = Math.round(valorFloat * 100);
        }
      }

      const payload = { ...formData, preco: precoEmCentavos };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        fetchAgendamentos();
        setDialogOpen(false);
        resetForm();
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Erro ao salvar agendamento.');
      }
    } catch (error) {
      console.error('Erro ao salvar agendamento:', error);
    }
  };

  const gerarSlotsBloqueio = (blockId) => {
    const slots = [];
    const [yearIni, monthIni, dayIni] = blockData.data_inicio.split('-').map(Number);
    const [yearFim, monthFim, dayFim] = blockData.data_fim.split('-').map(Number);

    const dIni = new Date(yearIni, monthIni - 1, dayIni, 12, 0, 0);
    const dFim = new Date(yearFim, monthFim - 1, dayFim, 12, 0, 0);

    for (let d = new Date(dIni); d <= dFim; d.setDate(d.getDate() + 1)) {
      const dataStr = format(d, 'yyyy-MM-dd');
      const [hIni, mIni] = blockData.hora_inicio.split(':').map(Number);
      const [hFim, mFim] = blockData.hora_fim.split(':').map(Number);

      let minAtual = hIni * 60 + mIni;
      const minFim = hFim * 60 + mFim;

      while (minAtual <= minFim) {
        const h = Math.floor(minAtual / 60).toString().padStart(2, '0');
        const m = (minAtual % 60).toString().padStart(2, '0');
        slots.push({ data: dataStr, hora: `${h}:${m}`, blockId });
        minAtual += parseInt(blockData.intervalo);
      }
    }
    return slots;
  };

  const handleBlockSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const blockId = 'block_' + Date.now();
      const slots = gerarSlotsBloqueio(blockId);

      if (slots.length === 0) {
        alert('Nenhum horário selecionado. Verifique os horários e datas.');
        return;
      }

      const requests = [];

      for (const slot of slots) {
        const payload = {
          cliente_nome: 'Bloqueio de Agenda',
          cliente_telefone: '',
          servico: 'Horário Bloqueado',
          data: slot.data,
          hora: slot.hora,
          status: 'Bloqueado',
          preco: 0,
          forma_pagamento: '-',
          observacoes: slot.blockId
        };

        if (blockData.barber === 'lucas' || blockData.barber === 'todos') {
          requests.push(fetch(`${import.meta.env.VITE_API_BASE_URL}/api/agendamentos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
          }));
        }
        if (blockData.barber === 'yuri' || blockData.barber === 'todos') {
          requests.push(fetch(`${import.meta.env.VITE_API_BASE_URL}/api/agendamentos-yuri`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
          }));
        }
        if ((blockData.barber === 'ruan' || blockData.barber === 'todos') && config.ruanAtivo === 'true') {
          requests.push(fetch(`${import.meta.env.VITE_API_BASE_URL}/api/agendamentos-ruan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
          }));
        }
      }

      await Promise.all(requests);
      alert(`${slots.length} horários foram bloqueados com sucesso!`);
      fetchAgendamentos();
      setBlockDialogOpen(false);
    } catch (error) {
      console.error('Erro ao bloquear agenda:', error);
      alert('Erro de conexão ao tentar bloquear a agenda.');
    }
  };

  const handleDelete = async (agendamento) => {
    const token = localStorage.getItem('token');

    if (agendamento.status === 'Bloqueado' && agendamento.observacoes?.startsWith('block_')) {
      const deleteGroup = confirm('ATENÇÃO: Este horário faz parte de um BLOQUEIO EM LOTE.\n\nClique em [OK] para excluir a rotina completa.\n\nClique em [Cancelar] se quiser excluir APENAS este horário específico.');

      if (deleteGroup) {
        try {
          const blockId = agendamento.observacoes;
          const itemsToDelete = agendamentos.filter(a => a.observacoes === blockId);

          const deleteRequests = itemsToDelete.map(item => {
            const baseUrl = getBaseUrlPorBarber(item.barber);
            return fetch(`${baseUrl}/${item.id}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` },
            });
          });

          await Promise.all(deleteRequests);
          fetchAgendamentos();
          alert('Bloqueio removido!');
        } catch (error) {
          alert('Erro ao tentar remover o bloqueio.');
        }
        return;
      } else {
        if (!confirm('Confirmar liberação APENAS deste horário específico?')) return;
      }
    } else if (agendamento.observacoes === 'Bloqueio automático de 1 hora') {
      if (!confirm('Este é o bloqueio automático de um serviço de 1 hora (Continuação). Tem certeza que deseja liberar este espaço?')) return;
    } else {
      const sLower = agendamento.servico ? agendamento.servico.toLowerCase() : '';
      const isLongo = sLower.includes('corte + barba') || sLower.includes('combo') || sLower.includes('luzes');

      if (isLongo) {
        if (!confirm('⚠️ Este é um serviço de 1 HORA.\n\nApós cancelar este registro, não esqueça de deletar manualmente o bloco de "(Continuação)" que está logo abaixo dele na agenda.\n\nDeseja excluir este agendamento principal?')) return;
      } else {
        if (!confirm('Tem certeza que deseja cancelar/excluir este registro?')) return;
      }
    }

    const baseUrl = getBaseUrlPorBarber(agendamento.barber);

    try {
      const response = await fetch(`${baseUrl}/${agendamento.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) fetchAgendamentos();
    } catch (error) {
      console.error('Erro ao cancelar agendamento:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      cliente_nome: '',
      cliente_telefone: '',
      servico: '',
      data: format(selectedDate || new Date(), 'yyyy-MM-dd'),
      hora: '',
      status: 'Pendente',
      preco: '',
      forma_pagamento: 'Dinheiro',
      observacoes: '',
      barber: isYuri ? 'yuri' : 'lucas'
    });
    setEditingAgendamento(null);
    setShowSuggestions(false);
  };

  const openEditDialog = (agendamento) => {
    setEditingAgendamento(agendamento);

    let safePreco = '';
    if (agendamento?.preco !== null && agendamento?.preco !== undefined) {
      const precoRaw = agendamento.preco;
      if (typeof precoRaw === 'string' && isNaN(Number(precoRaw))) {
        const limpa = precoRaw.replace(/[^\d,]/g, '');
        if (limpa) safePreco = limpa;
      } else {
        const numPreco = Number(precoRaw);
        if (!isNaN(numPreco)) {
          if (numPreco > 0 && numPreco < 500) {
            safePreco = numPreco.toString().replace('.', ',');
          } else {
            safePreco = (numPreco / 100).toString().replace('.', ',');
          }
        }
      }
    }

    setFormData({
      cliente_nome: agendamento?.cliente_nome ?? '',
      cliente_telefone: agendamento?.cliente_telefone ?? '',
      servico: agendamento?.servico ?? '',
      data: agendamento?.data ?? '',
      hora: agendamento?.hora ?? '',
      status: agendamento?.status ?? 'Pendente',
      preco: safePreco,
      forma_pagamento: agendamento?.forma_pagamento ?? 'Dinheiro',
      observacoes: agendamento?.observacoes ?? '',
      barber: agendamento?.barber ?? (isYuri ? 'yuri' : 'lucas')
    });
    setDialogOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Confirmado': return 'bg-green-950/50 text-green-400 border-[0.5px] border-green-900/50';
      case 'Pendente':   return 'bg-yellow-950/50 text-yellow-400 border-[0.5px] border-yellow-900/50';
      case 'Cancelado':  return 'bg-red-950/50 text-red-400 border-[0.5px] border-red-900/50';
      case 'Bloqueado':  return 'bg-neutral-800 text-neutral-400 border-[0.5px] border-neutral-700';
      default:           return 'bg-neutral-800 text-neutral-400 border-[0.5px] border-neutral-700';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Confirmado': return <CheckCircle className="h-3 w-3" />;
      case 'Pendente':   return <Clock className="h-3 w-3" />;
      case 'Cancelado':  return <AlertCircle className="h-3 w-3" />;
      case 'Bloqueado':  return <Lock className="h-3 w-3" />;
      default:           return <Clock className="h-3 w-3" />;
    }
  };

  const labelBarbeiroLiberacao = (b) => {
    if (b === 'lucas') return config.barberOneName;
    if (b === 'yuri') return config.barberTwoName;
    if (b === 'ruan') return config.barberThreeName;
    return 'Todos';
  };

  const renderTable = (barberKey, barbeiroNome, chaveConfig) => {
    const filtrados = agendamentos
      .filter(a => {
        const matchBarber = a.barber === barberKey;
        const matchDate = selectedDate ? a.data === format(selectedDate, 'yyyy-MM-dd') : true;
        return matchBarber && matchDate;
      })
      .sort((a, b) => a.hora.localeCompare(b.hora));

    return (
      <Card className="flex-1 min-w-[300px] bg-neutral-900/60 border-[0.5px] border-neutral-800 backdrop-blur-md shadow-xl overflow-hidden">
        <CardHeader className="border-b-[0.5px] border-neutral-800 bg-neutral-950/40 p-4 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg text-white font-black uppercase tracking-tight">
            <User className={`h-5 w-5 ${barberKey === 'lucas' ? 'text-[#DEAE60]' : barberKey === 'ruan' ? 'text-emerald-400' : 'text-neutral-400'}`} />
            <span>Agenda: {barbeiroNome}</span>
            {!isYuri && (
              <button
                type="button"
                onClick={() => handleRenameBarber(chaveConfig, barbeiroNome)}
                title="Renomear barbeiro"
                className="p-1 text-neutral-500 hover:text-[#DEAE60] transition-colors"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </CardTitle>
          {barberKey === 'ruan' && (
            <Badge className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[9px] uppercase">
              Iniciante
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest bg-neutral-950/80 border-b-[0.5px] border-neutral-800">
                <tr>
                  <th className="px-3 py-3">Hora</th>
                  <th className="px-3 py-3">Cliente</th>
                  <th className="px-3 py-3">Serviço</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-12 text-center text-neutral-500 italic font-medium">
                      Nenhum agendamento para este dia.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((a) => (
                    <tr key={a.id} className={`hover:bg-white/5 transition-colors ${a.status === 'Bloqueado' ? 'bg-neutral-950/50 opacity-60' : ''}`}>
                      <td className="px-3 py-3 font-black text-white text-base tracking-tight">{a.hora.substring(0, 5)}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col">
                          <span className={`font-bold ${a.status === 'Bloqueado' ? 'text-neutral-500' : 'text-neutral-100'}`}>{a.cliente_nome}</span>
                          {a.status !== 'Bloqueado' && (
                            <span className="text-[10px] text-neutral-400 flex items-center gap-1 font-medium mt-0.5 uppercase tracking-wide">
                              <Phone className="h-2.5 w-2.5 text-[#DEAE60]" /> {a.cliente_telefone || 'Sem tel.'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-neutral-300 text-xs font-semibold uppercase tracking-wide">{a.servico}</div>
                        {a.status !== 'Bloqueado' && (
                          <span className="text-[9px] text-neutral-500 font-bold uppercase">
                            {a.forma_pagamento || 'Não def.'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="outline" className={`${getStatusColor(a.status)} text-[9px] uppercase font-bold tracking-widest px-2 py-0.5`}>
                          <span className="flex items-center gap-1.5">
                            {getStatusIcon(a.status)}
                            {a.status}
                          </span>
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-right space-x-1 whitespace-nowrap">
                        {a.status !== 'Bloqueado' && (
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(a)} className="h-8 w-8 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30">
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(a)} className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-900/30">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter drop-shadow-md">Agenda de Atendimentos</h1>
          <p className="text-neutral-400 text-sm font-medium mt-1">Gerencie os horários da barbearia</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Botão Ativar/Desativar Agenda do Ruan */}
          {!isYuri && (
            <Button
              type="button"
              variant="outline"
              onClick={handleToggleRuan}
              className={`border-[0.5px] text-xs font-bold uppercase tracking-wider ${
                config.ruanAtivo === 'true'
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400 hover:bg-emerald-900/50'
                  : 'bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:bg-neutral-800'
              }`}
            >
              <Power className="h-3.5 w-3.5 mr-1.5" />
              {config.ruanAtivo === 'true' ? `${config.barberThreeName}: Ativo` : `${config.barberThreeName}: Desativado`}
            </Button>
          )}

          {/* Filtro de data (Domingos e Segundas agora habilitados para visualização) */}
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="bg-neutral-900/60 border-[0.5px] border-neutral-800 text-neutral-300 hover:bg-neutral-800 hover:text-white flex justify-center backdrop-blur-md">
                <CalendarDays className="h-4 w-4 mr-2 text-[#DEAE60]" />
                {selectedDate ? format(selectedDate, "dd 'de' MMMM", { locale: ptBR }) : 'Filtrar Data'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-white" align="end">
              <CalendarComponent
                mode="single"
                selected={selectedDate}
                onSelect={(date) => {
                  if (date) {
                    setSelectedDate(date);
                    setCalendarOpen(false);
                  }
                }}
                locale={ptBR}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          {/* BOTÃO LIBERAR HORÁRIOS (DOMINGO / SEGUNDA) */}
          {!isYuri && (
            <Dialog open={liberarDialogOpen} onOpenChange={setLiberarDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary" className="bg-emerald-950/80 border-[0.5px] border-emerald-700 hover:bg-emerald-900 text-emerald-300 transition-colors">
                  <Unlock className="h-4 w-4 mr-1.5 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider">Liberar Dias</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[520px] bg-white text-gray-900 border-gray-200 max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-gray-900 font-bold">Liberar Domingo ou Segunda-feira</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleLiberarSubmit} className="space-y-4 pt-3">
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Profissional(is)</Label>
                    <Select value={liberarData.barbeiro} onValueChange={(v) => setLiberarData({ ...liberarData, barbeiro: v })}>
                      <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        <SelectItem value="todos">Todos os barbeiros ativos</SelectItem>
                        <SelectItem value="lucas">Apenas {config.barberOneName}</SelectItem>
                        <SelectItem value="yuri">Apenas {config.barberTwoName}</SelectItem>
                        {config.ruanAtivo === 'true' && (
                          <SelectItem value="ruan">Apenas {config.barberThreeName}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 col-span-2">
                      <Label className="text-gray-700 font-semibold">Data a Liberar (Domingo ou Segunda)</Label>
                      <Input
                        type="date"
                        required
                        value={liberarData.data}
                        onChange={(e) => setLiberarData({ ...liberarData, data: e.target.value })}
                        className="bg-white border-gray-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-gray-700 font-semibold">Hora Inicial</Label>
                      <Input
                        type="time"
                        required
                        value={liberarData.hora_inicio}
                        onChange={(e) => setLiberarData({ ...liberarData, hora_inicio: e.target.value })}
                        className="bg-white border-gray-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-gray-700 font-semibold">Hora Final</Label>
                      <Input
                        type="time"
                        required
                        value={liberarData.hora_fim}
                        onChange={(e) => setLiberarData({ ...liberarData, hora_fim: e.target.value })}
                        className="bg-white border-gray-200"
                      />
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label className="text-gray-700 font-semibold">Intervalo dos horários:</Label>
                      <Select value={liberarData.intervalo} onValueChange={(v) => setLiberarData({ ...liberarData, intervalo: v })}>
                        <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-white border-gray-200">
                          <SelectItem value="30">A cada 30 Minutos</SelectItem>
                          <SelectItem value="60">A cada 1 Hora</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                    <Button type="button" variant="outline" onClick={() => setLiberarDialogOpen(false)}>Fechar</Button>
                    <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase">
                      Liberar Horários
                    </Button>
                  </div>
                </form>

                {/* Lista das liberações já cadastradas */}
                {diasLiberados.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                      Dias Especiais Liberados
                    </p>
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {diasLiberados.map(item => (
                        <div key={item.id} className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-xs">
                          <div>
                            <span className="font-bold text-gray-900">
                              {item.data.split('-').reverse().join('/')}
                            </span>{' '}
                            <span className="text-gray-600">
                              ({item.hora_inicio} às {item.hora_fim}) — <strong>{labelBarbeiroLiberacao(item.barbeiro)}</strong>
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoverLiberacao(item.id)}
                            className="h-7 w-7 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          )}

          {/* Modal de Bloqueio */}
          <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary" className="bg-neutral-800 border-[0.5px] border-neutral-700 hover:bg-neutral-700 text-white transition-colors">
                <Lock className="h-4 w-4 mr-1.5 text-neutral-400" />
                <span className="text-xs font-bold uppercase tracking-wider">Bloquear</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] bg-white text-gray-900 border-gray-200">
              <DialogHeader>
                <DialogTitle className="text-gray-900 font-bold">Bloquear Horários na Agenda</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleBlockSubmit} className="space-y-4 pt-4">
                {!isYuri && (
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Agenda(s) a bloquear</Label>
                    <Select value={blockData.barber} onValueChange={(v) => setBlockData({ ...blockData, barber: v })}>
                      <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        <SelectItem value="todos">Geral (Todos ativos)</SelectItem>
                        <SelectItem value="lucas">Apenas {config.barberOneName}</SelectItem>
                        <SelectItem value="yuri">Apenas {config.barberTwoName}</SelectItem>
                        {config.ruanAtivo === 'true' && (
                          <SelectItem value="ruan">Apenas {config.barberThreeName}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Data de Início</Label>
                    <Input type="date" required value={blockData.data_inicio} onChange={(e) => setBlockData({ ...blockData, data_inicio: e.target.value })} className="bg-white border-gray-200" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Data Final</Label>
                    <Input type="date" required value={blockData.data_fim} onChange={(e) => setBlockData({ ...blockData, data_fim: e.target.value })} className="bg-white border-gray-200" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Hora Inicial</Label>
                    <Input type="time" required value={blockData.hora_inicio} onChange={(e) => setBlockData({ ...blockData, hora_inicio: e.target.value })} className="bg-white border-gray-200" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Hora Final</Label>
                    <Input type="time" required value={blockData.hora_fim} onChange={(e) => setBlockData({ ...blockData, hora_fim: e.target.value })} className="bg-white border-gray-200" />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label className="text-gray-700 font-semibold">Gerar bloqueios a cada:</Label>
                    <Select value={blockData.intervalo} onValueChange={(v) => setBlockData({ ...blockData, intervalo: v })}>
                      <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        <SelectItem value="15">15 Minutos</SelectItem>
                        <SelectItem value="30">30 Minutos</SelectItem>
                        <SelectItem value="60">1 Hora</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
                  <Button type="button" variant="outline" className="text-gray-700 border-gray-200 hover:bg-gray-50" onClick={() => setBlockDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit" className="bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-black uppercase">Aplicar Bloqueio</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Modal de Novo Agendamento */}
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-black transition-transform active:scale-95 shadow-xl shadow-black/20">
                <Plus className="h-4 w-4 mr-1.5" />
                <span className="text-xs uppercase tracking-wider">Novo</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] bg-white text-gray-900 border-gray-200">
              <DialogHeader>
                <DialogTitle className="text-gray-900 font-bold">{editingAgendamento ? 'Editar Agendamento' : 'Novo Agendamento'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  {!isYuri && (
                    <div className="space-y-2 col-span-2">
                      <Label className="text-gray-700 font-semibold">Barbeiro</Label>
                      <Select
                        value={formData.barber}
                        onValueChange={(v) => setFormData({ ...formData, barber: v, servico: '', preco: '' })}
                      >
                        <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-white border-gray-200">
                          <SelectItem value="lucas">{config.barberOneName}</SelectItem>
                          <SelectItem value="yuri">{config.barberTwoName}</SelectItem>
                          {config.ruanAtivo === 'true' && (
                            <SelectItem value="ruan">{config.barberThreeName} (Iniciante)</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2 col-span-2 relative">
                    <Label className="text-gray-700 font-semibold">Nome do Cliente</Label>
                    <Input
                      required
                      value={formData.cliente_nome}
                      onChange={handleNameChange}
                      onFocus={() => { if (formData.cliente_nome) setShowSuggestions(true); }}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                      placeholder="Nome completo ou digite para buscar..."
                      className="bg-white border-gray-200 text-gray-900"
                    />

                    {showSuggestions && filteredClientes.length > 0 && (
                      <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto mt-1">
                        {filteredClientes.map((c, idx) => (
                          <li
                            key={idx}
                            className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm transition-colors border-b border-gray-100 last:border-0"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectClient(c);
                            }}
                          >
                            <div className="font-semibold text-gray-800">{c.nome}</div>
                            {c.telefone && <div className="text-xs text-gray-500">{c.telefone}</div>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-2 col-span-2">
                    <Label className="text-gray-700 font-semibold">Telefone do Cliente</Label>
                    <Input
                      value={formData.cliente_telefone}
                      onChange={(e) => setFormData({ ...formData, cliente_telefone: e.target.value })}
                      placeholder="(00) 00000-0000"
                      className="bg-white border-gray-200 text-gray-900"
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label className="text-gray-700 font-semibold">Serviço</Label>
                    <Select value={formData.servico} onValueChange={handleServicoChange}>
                      <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue placeholder="Selecione o serviço" /></SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        {servicosDisponiveisModal.map(s => (
                          <SelectItem key={s.id || s.nome} value={s.nome}>
                            {s.nome} — R$ {Number(s.preco).toFixed(2).replace('.', ',')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Data</Label>
                    <Input
                      type="date"
                      required
                      value={formData.data}
                      onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                      className="bg-white border-gray-200 text-gray-900"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Hora</Label>
                    <Input
                      type="time"
                      required
                      value={formData.hora}
                      onChange={(e) => setFormData({ ...formData, hora: e.target.value })}
                      className="bg-white border-gray-200 text-gray-900"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Preço (R$)</Label>
                    <Input
                      value={formData.preco}
                      onChange={(e) => setFormData({ ...formData, preco: e.target.value })}
                      placeholder="0,00"
                      className="bg-white border-gray-200 text-gray-900"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-700 font-semibold">Forma de Pagamento</Label>
                    <Select value={formData.forma_pagamento} onValueChange={(v) => setFormData({ ...formData, forma_pagamento: v })}>
                      <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        {formasPagamento.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label className="text-gray-700 font-semibold">Status</Label>
                    <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                      <SelectTrigger className="bg-white border-gray-200 text-gray-900"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-gray-200">
                        <SelectItem value="Pendente">Pendente</SelectItem>
                        <SelectItem value="Confirmado">Confirmado</SelectItem>
                        <SelectItem value="Cancelado">Cancelado</SelectItem>
                        <SelectItem value="Bloqueado">Bloqueado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
                  <Button type="button" variant="outline" className="text-gray-700 border-gray-200 hover:bg-gray-50" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit" className="bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-black uppercase">
                    {editingAgendamento ? 'Salvar Alterações' : 'Criar Agendamento'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* COLUNAS DAS AGENDAS */}
      <div className="flex flex-col xl:flex-row gap-6 overflow-x-auto pb-2">
        {!isYuri && renderTable('lucas', config.barberOneName, 'barberOneName')}
        {renderTable('yuri', config.barberTwoName, 'barberTwoName')}
        {!isYuri && config.ruanAtivo === 'true' && renderTable('ruan', config.barberThreeName, 'barberThreeName')}
      </div>
    </div>
  );
};

export default Agenda;

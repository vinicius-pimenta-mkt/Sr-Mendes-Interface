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
import { Scissors, Plus, Edit, Trash2, Clock, UserCheck } from 'lucide-react';

const Servicos = () => {
  const [servicos, setServicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingServico, setEditingServico] = useState(null);

  const [formData, setFormData] = useState({
    nome: '',
    preco: '',
    duracao: '30',
    categoria: 'padrao'
  });

  useEffect(() => {
    fetchServicos();
  }, []);

  const fetchServicos = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/servicos`);
      if (response.ok) {
        const data = await response.json();
        setServicos(data);
      }
    } catch (error) {
      console.error('Erro ao carregar serviços:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = (categoriaDefault = 'padrao') => {
    setFormData({
      nome: '',
      preco: '',
      duracao: '30',
      categoria: categoriaDefault
    });
    setEditingServico(null);
  };

  const openNewDialog = (categoria = 'padrao') => {
    resetForm(categoria);
    setDialogOpen(true);
  };

  const openEditDialog = (servico) => {
    setEditingServico(servico);
    setFormData({
      nome: servico.nome,
      preco: Number(servico.preco).toFixed(2).replace('.', ','),
      duracao: String(servico.duracao || 30),
      categoria: servico.categoria || 'padrao'
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingServico
        ? `${import.meta.env.VITE_API_BASE_URL}/api/servicos/${editingServico.id}`
        : `${import.meta.env.VITE_API_BASE_URL}/api/servicos`;
      const method = editingServico ? 'PUT' : 'POST';

      const precoFloat = parseFloat(formData.preco.toString().replace(/[^\d.,]/g, '').replace(',', '.'));
      if (isNaN(precoFloat) || precoFloat < 0) {
        alert('Informe um valor válido para o serviço.');
        return;
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          nome: formData.nome,
          preco: precoFloat,
          duracao: parseInt(formData.duracao) || 30,
          categoria: formData.categoria
        })
      });

      if (response.ok) {
        fetchServicos();
        setDialogOpen(false);
        resetForm();
      } else {
        const err = await response.json();
        alert(err.error || 'Erro ao salvar serviço.');
      }
    } catch (error) {
      console.error('Erro ao salvar serviço:', error);
    }
  };

  const handleDelete = async (servico) => {
    if (!confirm(`Tem certeza que deseja excluir o serviço "${servico.nome}"?`)) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/servicos/${servico.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchServicos();
      }
    } catch (error) {
      console.error('Erro ao excluir serviço:', error);
    }
  };

  const servicosPadrao = servicos.filter(s => (s.categoria || 'padrao') === 'padrao');
  const servicosIniciante = servicos.filter(s => s.categoria === 'iniciante');

  const renderTabelaServicos = (titulo, subtitulo, lista, categoria, destaqueDourado = true) => (
    <Card className="flex-1 bg-neutral-900/60 border-[0.5px] border-neutral-800 backdrop-blur-md shadow-xl overflow-hidden">
      <CardHeader className="border-b-[0.5px] border-neutral-800 bg-neutral-950/40 p-4 flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg text-white font-black uppercase tracking-tight">
            {destaqueDourado ? (
              <Scissors className="h-5 w-5 text-[#DEAE60]" />
            ) : (
              <UserCheck className="h-5 w-5 text-emerald-400" />
            )}
            {titulo}
          </CardTitle>
          <p className="text-xs text-neutral-400 mt-0.5">{subtitulo}</p>
        </div>
        <Button
          size="sm"
          onClick={() => openNewDialog(categoria)}
          className={
            destaqueDourado
              ? 'bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-black uppercase text-xs'
              : 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-black uppercase text-xs'
          }
        >
          <Plus className="h-4 w-4 mr-1" /> Adicionar
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest bg-neutral-950/80 border-b-[0.5px] border-neutral-800">
              <tr>
                <th className="px-4 py-3">Serviço</th>
                <th className="px-4 py-3">Duração</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {loading ? (
                <tr>
                  <td colSpan="4" className="px-4 py-10 text-center text-neutral-400">
                    Carregando serviços...
                  </td>
                </tr>
              ) : lista.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 py-10 text-center text-neutral-500 italic">
                    Nenhum serviço cadastrado nesta tabela.
                  </td>
                </tr>
              ) : (
                lista.map((s) => (
                  <tr key={s.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 font-bold text-neutral-100">{s.nome}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="bg-neutral-800/80 text-neutral-300 border-neutral-700 text-[10px] font-bold">
                        <Clock className="h-3 w-3 mr-1 text-[#DEAE60]" />
                        {s.duracao === 60 ? '1 Hora' : `${s.duracao || 30} min`}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-black text-[#DEAE60]">
                      R$ {Number(s.preco).toFixed(2).replace('.', ',')}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(s)}
                        className="h-8 w-8 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(s)}
                        className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-900/30"
                      >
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter drop-shadow-md">
            Catálogo de Serviços
          </h1>
          <p className="text-neutral-400 text-sm font-medium mt-1">
            Gerencie os preços e serviços exibidos na agenda e no link público
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button
              onClick={() => openNewDialog('padrao')}
              className="bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-black uppercase tracking-wider text-xs shadow-xl"
            >
              <Plus className="h-4 w-4 mr-2" /> Novo Serviço
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[450px] bg-white text-gray-900 border-gray-200">
            <DialogHeader>
              <DialogTitle className="text-gray-900 font-bold">
                {editingServico ? 'Editar Serviço' : 'Cadastrar Novo Serviço'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label className="text-gray-700 font-semibold">Tabela / Profissional</Label>
                <Select
                  value={formData.categoria}
                  onValueChange={(v) => setFormData({ ...formData, categoria: v })}
                >
                  <SelectTrigger className="bg-white border-gray-200 text-gray-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-gray-200">
                    <SelectItem value="padrao">Tabela Padrão (Lucas e Yuri)</SelectItem>
                    <SelectItem value="iniciante">Barbeiro Iniciante (Ruan)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-gray-700 font-semibold">Nome do Serviço</Label>
                <Input
                  required
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: Corte Masculino"
                  className="bg-white border-gray-200 text-gray-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-700 font-semibold">Valor (R$)</Label>
                  <Input
                    required
                    value={formData.preco}
                    onChange={(e) => setFormData({ ...formData, preco: e.target.value })}
                    placeholder="45,00"
                    className="bg-white border-gray-200 text-gray-900"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-700 font-semibold">Duração na Agenda</Label>
                  <Select
                    value={formData.duracao}
                    onValueChange={(v) => setFormData({ ...formData, duracao: v })}
                  >
                    <SelectTrigger className="bg-white border-gray-200 text-gray-900">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-gray-200">
                      <SelectItem value="30">30 Minutos</SelectItem>
                      <SelectItem value="60">1 Hora (2 blocos)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
                <Button
                  type="button"
                  variant="outline"
                  className="text-gray-700 border-gray-200 hover:bg-gray-50"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="bg-[#DEAE60] hover:bg-[#DEAE60]/90 text-neutral-950 font-black uppercase"
                >
                  {editingServico ? 'Salvar Alterações' : 'Criar Serviço'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* DUAS TABELAS LADO A LADO: PADRÃO (LUCAS/YURI) E INICIANTE (RUAN) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {renderTabelaServicos(
          'Lucas e Yuri (Tabela Padrão)',
          'Serviços e valores regulares da barbearia',
          servicosPadrao,
          'padrao',
          true
        )}

        {renderTabelaServicos(
          'Ruan (Barbeiro Iniciante)',
          'Valores promocionais de barbeiro iniciante',
          servicosIniciante,
          'iniciante',
          false
        )}
      </div>
    </div>
  );
};

export default Servicos;

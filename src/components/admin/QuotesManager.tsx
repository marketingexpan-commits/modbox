import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Phone,
  MapPin,
  Clock,
  Camera,
  Image as ImageIcon,
  X,
  Edit3,
  Trash2,
  CheckCircle2,
  ArrowRightCircle,
  ZoomIn,
  List,
  FileText
} from 'lucide-react';
import { useModBox } from '../../context/ModBoxContext';
import { QuoteItem, QuoteStatus, QuoteAttachment } from '../../types';
import { Modal } from '../common/Modal';
import { CameraCaptureModal } from '../common/CameraCaptureModal';
import { processQuotePhoto } from '../../services/quotePhoto';

interface QuotesManagerProps {
  onNavigateToSales?: () => void;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const BRAZIL_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const MAX_ATTACHMENTS = 4;

const STATUS_CONFIG: Record<QuoteStatus, { label: string; badgeClass: string; dotClass: string }> = {
  agendado: {
    label: 'Agendado',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400'
  },
  enviado: {
    label: 'Enviado',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400'
  },
  aprovado: {
    label: 'Aprovado',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400'
  },
  recusado: {
    label: 'Recusado',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-400'
  }
};

const getTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatCurrency = (val?: number) => {
  if (!val || val <= 0) return null;
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

export const QuotesManager: React.FC<QuotesManagerProps> = ({ onNavigateToSales }) => {
  const { quotes, addQuote, updateQuote, deleteQuote, addSale, containers } = useModBox();

  const [viewMode, setViewMode] = useState<'calendario' | 'lista'>('calendario');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDayStr, setSelectedDayStr] = useState<string>(() => getTodayStr());

  // Filtros e paginação (modo Lista)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | QuoteStatus>('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, pageSize]);

  // Modal Criar / Editar Orçamento
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Foz do Iguaçu');
  const [stateUf, setStateUf] = useState('PR');
  const [scheduledDate, setScheduledDate] = useState(() => getTodayStr());
  const [scheduledTime, setScheduledTime] = useState('09:00');
  const [serviceDescription, setServiceDescription] = useState('');
  const [estimatedValue, setEstimatedValue] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<QuoteStatus>('agendado');
  const [attachments, setAttachments] = useState<QuoteAttachment[]>([]);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Lightbox para ampliar desenho / croqui
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string; title: string } | null>(null);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage]);

  const isTouchDevice =
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const handlePrevMonth = () => setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  const handleGoToToday = () => {
    const today = getTodayStr();
    setCurrentDate(new Date());
    setSelectedDayStr(today);
  };

  const openNewQuoteModal = (defaultDate?: string) => {
    setEditingQuoteId(null);
    setClientName('');
    setClientPhone('');
    setAddress('');
    setCity('Foz do Iguaçu');
    setStateUf('PR');
    setScheduledDate(defaultDate || selectedDayStr || getTodayStr());
    setScheduledTime('09:00');
    setServiceDescription('');
    setEstimatedValue('');
    setNotes('');
    setStatus('agendado');
    setAttachments([]);
    setIsModalOpen(true);
  };

  const openEditQuoteModal = (q: QuoteItem) => {
    setEditingQuoteId(q.id);
    setClientName(q.clientName);
    setClientPhone(q.clientPhone || '');
    setAddress(q.address || '');
    setCity(q.city || '');
    setStateUf(q.state || 'PR');
    setScheduledDate(q.scheduledDate);
    setScheduledTime(q.scheduledTime || '09:00');
    setServiceDescription(q.serviceDescription || '');
    setEstimatedValue(q.estimatedValue ? String(q.estimatedValue) : '');
    setNotes(q.notes || '');
    setStatus(q.status);
    setAttachments(q.attachments || []);
    setIsModalOpen(true);
  };

  const handleAddPhotoFile = async (file: File) => {
    if (attachments.length >= MAX_ATTACHMENTS) {
      alert(`Você pode anexar até ${MAX_ATTACHMENTS} fotos por orçamento.`);
      return;
    }
    setPhotoLoading(true);
    try {
      const dataUrl = await processQuotePhoto(file);
      const newAtt: QuoteAttachment = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        caption: '',
        addedAt: new Date().toISOString()
      };
      setAttachments(prev => [...prev, newAtt]);
    } catch (err: any) {
      alert(err?.message || 'Não foi possível carregar a foto. Tente novamente.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await handleAddPhotoFile(file);
  };

  const handleUpdateCaption = (attId: string, caption: string) => {
    setAttachments(prev => prev.map(a => (a.id === attId ? { ...a, caption } : a)));
  };

  const handleRemoveAttachment = (attId: string) => {
    setAttachments(prev => prev.filter(a => a.id !== attId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      alert('Informe o nome do cliente.');
      return;
    }

    const numericEst = estimatedValue ? Number(estimatedValue) : undefined;
    const payload = {
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateUf,
      scheduledDate,
      scheduledTime,
      serviceDescription: serviceDescription.trim(),
      estimatedValue: numericEst && numericEst > 0 ? numericEst : undefined,
      notes: notes.trim(),
      status,
      attachments
    };

    if (editingQuoteId) {
      updateQuote(editingQuoteId, payload);
    } else {
      addQuote(payload);
    }
    setSelectedDayStr(scheduledDate);
    setIsModalOpen(false);
  };

  const handleConvertToSale = (q: QuoteItem) => {
    if (q.convertedSaleId) {
      if (onNavigateToSales) onNavigateToSales();
      return;
    }
    const ok = window.confirm(
      `Converter o orçamento ${q.quoteNumber} (${q.clientName}) em uma Venda em "Vendas & Pedidos"?`
    );
    if (!ok) return;

    const total = q.estimatedValue || 0;
    const defaultModel = containers[0];
    const newSaleId = addSale({
      client: {
        name: q.clientName,
        document: '-',
        phone: q.clientPhone || '-',
        email: ''
      },
      installationAddress: {
        street: q.address || '-',
        number: '-',
        neighborhood: '-',
        city: q.city || 'Foz do Iguaçu',
        state: q.state || 'PR',
        zipCode: '-',
        landmark: q.notes || ''
      },
      containerModelId: defaultModel?.id || 'custom',
      containerName: q.serviceDescription || defaultModel?.name || 'Produto ModBox',
      productType: defaultModel?.productType || 'cobertura_metalica',
      customizations: q.serviceDescription ? [q.serviceDescription] : [],
      financials: {
        totalAmount: total,
        downPayment: 0,
        balanceDue: total,
        paymentMethod: 'A combinar',
        paymentStatus: 'pendente',
        productionCost: Math.round(total * 0.5),
        grossProfit: Math.round(total * 0.5)
      },
      schedule: {
        scheduledDate: q.scheduledDate || getTodayStr(),
        scheduledTime: q.scheduledTime || '08:30',
        estimatedDurationHours: 8,
        estimatedDurationDays: 1,
        endDate: q.scheduledDate || getTodayStr()
      },
      assignedCollaboratorIds: [],
      status: 'projeto_aprovado',
      checklist: {
        nivelamento_sapatas: false,
        descarregamento_munck: false,
        fixacao_estrutural: false,
        conexao_eletrica_geral: false,
        ligacao_hidraulica_esgoto: false,
        vedacao_silicone_pu: false,
        limpeza_e_higienizacao: false,
        termo_entrega_assinado: false
      },
      notes: q.notes
        ? [{ id: `note-${Date.now()}`, text: `Origem ${q.quoteNumber}: ${q.notes}`, timestamp: new Date().toLocaleString('pt-BR'), author: 'Orçamentos' }]
        : [],
      materialStatus: 'nao_pedido',
      pendingItems: [],
      pendingNotes: ''
    });

    updateQuote(q.id, { status: 'aprovado', convertedSaleId: newSaleId });
    alert(`Venda criada com sucesso a partir do orçamento ${q.quoteNumber}!`);
    if (onNavigateToSales) onNavigateToSales();
  };

  // Calendário mensal independente (somente orçamentos)
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    const days: Array<{
      dateStr: string;
      dayNum: number;
      isCurrentMonth: boolean;
      dayQuotes: QuoteItem[];
    }> = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const pm = currentMonth === 0 ? 11 : currentMonth - 1;
      const py = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = `${py}-${String(pm + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      days.push({
        dateStr,
        dayNum,
        isCurrentMonth: false,
        dayQuotes: quotes.filter(q => q.scheduledDate === dateStr)
      });
    }

    for (let day = 1; day <= totalDaysInMonth; day++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        dateStr,
        dayNum: day,
        isCurrentMonth: true,
        dayQuotes: quotes.filter(q => q.scheduledDate === dateStr)
      });
    }

    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const nm = currentMonth === 11 ? 0 : currentMonth + 1;
      const ny = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = `${ny}-${String(nm + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({
        dateStr,
        dayNum: i,
        isCurrentMonth: false,
        dayQuotes: quotes.filter(q => q.scheduledDate === dateStr)
      });
    }

    return days;
  }, [currentYear, currentMonth, quotes]);

  const selectedDayQuotes = useMemo(() => {
    return quotes
      .filter(q => q.scheduledDate === selectedDayStr)
      .sort((a, b) => (a.scheduledTime || '').localeCompare(b.scheduledTime || ''));
  }, [quotes, selectedDayStr]);

  const filteredQuotes = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return quotes
      .filter(q => {
        const matchesSearch =
          !term ||
          q.clientName.toLowerCase().includes(term) ||
          q.quoteNumber.toLowerCase().includes(term) ||
          (q.serviceDescription || '').toLowerCase().includes(term) ||
          (q.city || '').toLowerCase().includes(term) ||
          (q.notes || '').toLowerCase().includes(term);
        const matchesStatus = statusFilter === 'todos' || q.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const cmp = (b.scheduledDate || '').localeCompare(a.scheduledDate || '');
        if (cmp !== 0) return cmp;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [quotes, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredQuotes.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedQuotes = filteredQuotes.slice(startIndex, startIndex + pageSize);

  const monthStats = useMemo(() => {
    const prefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    const inMonth = quotes.filter(q => q.scheduledDate.startsWith(prefix));
    return {
      totalMonth: inMonth.length,
      agendados: quotes.filter(q => q.status === 'agendado').length,
      enviados: quotes.filter(q => q.status === 'enviado').length,
      aprovados: quotes.filter(q => q.status === 'aprovado').length
    };
  }, [quotes, currentYear, currentMonth]);

  const renderQuoteCard = (q: QuoteItem) => {
    const stCfg = STATUS_CONFIG[q.status];
    const valueFmt = formatCurrency(q.estimatedValue);
    const cityState = [q.city, q.state].filter(Boolean).join('/');

    return (
      <div
        key={q.id}
        className="bg-dark-900 border border-white/10 hover:border-gold-500/35 rounded-2xl p-4 space-y-3 transition-all"
      >
        {/* Cabeçalho do Orçamento */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[11px] font-extrabold text-gold-400 px-2 py-0.5 rounded-md bg-gold-500/10 border border-gold-500/25">
                {q.quoteNumber}
              </span>
              <h4 className="font-bold text-white text-sm sm:text-base">{q.clientName}</h4>
              {q.convertedSaleId && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Convertido em Venda
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400 mt-1.5">
              <span className="flex items-center gap-1 font-mono text-gold-300">
                <CalendarIcon className="w-3 h-3" />
                {new Date(q.scheduledDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                {q.scheduledTime ? ` às ${q.scheduledTime}` : ''}
              </span>

              {q.clientPhone && (
                <a
                  href={`https://wa.me/55${q.clientPhone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-gold-400 hover:underline font-medium"
                >
                  <Phone className="w-3 h-3" />
                  <span>{q.clientPhone}</span>
                </a>
              )}

              {(q.address || cityState) && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-gray-500" />
                  <span>{[q.address, cityState].filter(Boolean).join(' • ')}</span>
                </span>
              )}
            </div>
          </div>

          {/* Seletor rápido de Status */}
          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={q.status}
              onChange={e => updateQuote(q.id, { status: e.target.value as QuoteStatus })}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border focus:outline-none cursor-pointer ${stCfg.badgeClass}`}
              title="Alterar status do orçamento"
            >
              <option value="agendado" className="bg-dark-900 text-white">Agendado</option>
              <option value="enviado" className="bg-dark-900 text-white">Enviado</option>
              <option value="aprovado" className="bg-dark-900 text-white">Aprovado</option>
              <option value="recusado" className="bg-dark-900 text-white">Recusado</option>
            </select>
          </div>
        </div>

        {/* Descrição do serviço / medidas */}
        {(q.serviceDescription || valueFmt || q.notes) && (
          <div className="bg-dark-950/70 p-3 rounded-xl border border-white/5 space-y-1.5 text-xs">
            {q.serviceDescription && (
              <div className="text-gray-100 font-medium whitespace-pre-line">
                {q.serviceDescription}
              </div>
            )}
            {q.notes && (
              <div className="text-[11px] text-gray-400">
                <strong className="text-gray-300">Obs:</strong> {q.notes}
              </div>
            )}
            {valueFmt && (
              <div className="text-xs font-mono font-bold text-emerald-400 pt-1">
                Valor estimado: {valueFmt}
              </div>
            )}
          </div>
        )}

        {/* Desenhos no Papel / Fotos Anexadas */}
        {(q.attachments || []).length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/90 flex items-center gap-1">
              <Camera className="w-3 h-3" />
              <span>Fotos & Anexos ({q.attachments.length})</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {q.attachments.map(att => (
                <button
                  key={att.id}
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      url: att.dataUrl,
                      caption: att.caption,
                      title: `${q.quoteNumber} — ${q.clientName}`
                    })
                  }
                  className="group relative rounded-xl overflow-hidden border border-white/10 hover:border-gold-500/60 bg-black text-left cursor-zoom-in transition-all"
                  title="Clique para ampliar o desenho / foto"
                >
                  <img
                    src={att.dataUrl}
                    alt={att.caption || 'Desenho do orçamento'}
                    className="w-full h-24 object-cover"
                  />
                  <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <ZoomIn className="w-5 h-5 text-white drop-shadow" />
                  </span>
                  {att.caption && (
                    <div className="px-2 py-1 bg-dark-950/90 text-[10px] text-gray-300 truncate">
                      {att.caption}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Ações */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
          <button
            type="button"
            onClick={() => handleConvertToSale(q)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              q.convertedSaleId
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                : 'bg-gold-500/15 hover:bg-gold-500 text-gold-300 hover:text-black border border-gold-500/30'
            }`}
          >
            <ArrowRightCircle className="w-3.5 h-3.5" />
            <span>{q.convertedSaleId ? 'Ver em Vendas & Pedidos' : 'Converter em Venda'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openEditQuoteModal(q)}
              title="Editar orçamento / anexar fotos"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-gray-300 hover:text-gold-400 hover:bg-dark-800 rounded-lg transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Excluir o orçamento ${q.quoteNumber} (${q.clientName})?`)) {
                  deleteQuote(q.id);
                }
              }}
              title="Excluir orçamento"
              className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-dark-800 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-dark-850 p-4 sm:p-6 rounded-2xl border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Agenda de Orçamentos</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            Visitas, medidas e propostas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNewQuoteModal()}
          className="flex items-center gap-2 bg-gold-500 hover:bg-gold-600 text-black font-bold px-4 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Novo Orçamento</span>
        </button>
      </div>

      {/* KPIs rápidos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-dark-850 p-4 rounded-xl border border-white/5">
          <span className="text-[10px] uppercase font-bold text-gray-400 block">
            No Mês ({MONTH_NAMES[currentMonth].slice(0, 3)}/{String(currentYear).slice(-2)})
          </span>
          <div className="text-xl font-extrabold text-gold-400 font-mono mt-1">
            {monthStats.totalMonth}
          </div>
        </div>
        <div className="bg-dark-850 p-4 rounded-xl border border-sky-500/20">
          <span className="text-[10px] uppercase font-bold text-sky-400 block">Agendados</span>
          <div className="text-xl font-extrabold text-sky-300 font-mono mt-1">
            {monthStats.agendados}
          </div>
        </div>
        <div className="bg-dark-850 p-4 rounded-xl border border-amber-500/20">
          <span className="text-[10px] uppercase font-bold text-amber-400 block">Enviados</span>
          <div className="text-xl font-extrabold text-amber-300 font-mono mt-1">
            {monthStats.enviados}
          </div>
        </div>
        <div className="bg-dark-850 p-4 rounded-xl border border-emerald-500/20">
          <span className="text-[10px] uppercase font-bold text-emerald-400 block">Aprovados</span>
          <div className="text-xl font-extrabold text-emerald-300 font-mono mt-1">
            {monthStats.aprovados}
          </div>
        </div>
      </div>

      {/* Barra de Navegação e Alternador de Visão */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-dark-850 p-3 sm:p-4 rounded-2xl border border-white/5">
        {viewMode === 'calendario' ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-dark-950 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-800 rounded-lg transition-colors cursor-pointer"
                title="Mês Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 text-xs sm:text-sm font-bold text-gold-400 min-w-[140px] text-center font-mono">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </div>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-800 rounded-lg transition-colors cursor-pointer"
                title="Próximo Mês"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleGoToToday}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-dark-800 hover:bg-dark-750 text-gold-400 border border-gold-500/20 transition-all cursor-pointer"
            >
              Hoje
            </button>
          </div>
        ) : (
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar cliente, medidas (ex: 5x1, telha) ou cidade..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-dark-950 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold-500/50"
            />
          </div>
        )}

        <div className="flex items-center bg-dark-950 p-1 rounded-xl border border-white/10 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('calendario')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'calendario' ? 'bg-gold-500 text-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendário</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('lista')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'lista' ? 'bg-gold-500 text-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Lista ({quotes.length})</span>
          </button>
        </div>
      </div>

      {/* CONTEÚDO PRINCIPAL */}
      {viewMode === 'calendario' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Grade do Calendário (2 cols) */}
          <div className="lg:col-span-2 bg-dark-850 p-4 sm:p-5 rounded-2xl border border-white/5 space-y-4">
            <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-bold uppercase tracking-wider text-gray-500">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map(day => {
                const isSelected = day.dateStr === selectedDayStr;
                const isToday = day.dateStr === getTodayStr();
                const count = day.dayQuotes.length;

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => setSelectedDayStr(day.dateStr)}
                    className={`min-h-[76px] sm:min-h-[88px] p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gold-500/15 border-gold-500 ring-1 ring-gold-500/40'
                        : day.isCurrentMonth
                        ? 'bg-dark-900 border-white/5 hover:border-gold-500/30'
                        : 'bg-dark-950/60 border-white/[0.02] opacity-45'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-mono font-bold ${
                          isSelected
                            ? 'text-gold-400'
                            : isToday
                            ? 'text-sky-400'
                            : day.isCurrentMonth
                            ? 'text-white'
                            : 'text-gray-600'
                        }`}
                      >
                        {day.dayNum}
                      </span>
                      {count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-gold-500/20 text-gold-300 border border-gold-500/30">
                          {count}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 w-full my-1">
                      {day.dayQuotes.slice(0, 2).map(q => (
                        <div
                          key={q.id}
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-dark-800 text-gray-200 border border-white/10 truncate"
                          title={`${q.clientName} — ${q.serviceDescription}`}
                        >
                          {q.clientName.split(' ')[0]}
                        </div>
                      ))}
                      {count > 2 && (
                        <span className="text-[9px] text-gold-400 block text-right font-semibold">
                          +{count - 2} mais
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Painel Lateral do Dia Selecionado (1 col) */}
          <div className="bg-dark-850 p-5 rounded-2xl border border-gold-500/20 space-y-4">
            <div className="border-b border-white/5 pb-3 flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] uppercase font-bold text-gold-400 tracking-wider block">
                  Orçamentos do Dia
                </span>
                <h3 className="text-base font-extrabold text-white capitalize mt-0.5">
                  {new Date(selectedDayStr + 'T00:00:00').toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric'
                  })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openNewQuoteModal(selectedDayStr)}
                className="p-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-black font-bold transition-colors cursor-pointer shrink-0"
                title="Agendar orçamento neste dia"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            {selectedDayQuotes.length === 0 ? (
              <div className="bg-dark-900 p-5 rounded-xl border border-dashed border-white/10 text-center space-y-2">
                <FileText className="w-7 h-7 text-gray-600 mx-auto" />
                <p className="text-xs font-semibold text-gray-300">
                  Nenhum orçamento agendado para este dia.
                </p>
                <button
                  type="button"
                  onClick={() => openNewQuoteModal(selectedDayStr)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500/15 hover:bg-gold-500 text-gold-300 hover:text-black border border-gold-500/30 text-xs font-bold transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agendar neste dia</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">
                {selectedDayQuotes.map(renderQuoteCard)}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MODO LISTA COMPLETA */
        <div className="space-y-4">
          {/* Filtros de Status */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'todos', label: `Todos (${quotes.length})` },
                { id: 'agendado', label: `Agendados (${quotes.filter(q => q.status === 'agendado').length})` },
                { id: 'enviado', label: `Enviados (${quotes.filter(q => q.status === 'enviado').length})` },
                { id: 'aprovado', label: `Aprovados (${quotes.filter(q => q.status === 'aprovado').length})` },
                { id: 'recusado', label: `Recusados (${quotes.filter(q => q.status === 'recusado').length})` }
              ] as const
            ).map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-gold-500 text-black font-bold'
                    : 'bg-dark-850 text-gray-400 hover:text-white border border-white/5'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {paginatedQuotes.length === 0 ? (
            <div className="bg-dark-850 border border-white/5 rounded-2xl p-10 text-center text-sm text-gray-400">
              Nenhum orçamento encontrado.
            </div>
          ) : (
            <div className="space-y-3">{paginatedQuotes.map(renderQuoteCard)}</div>
          )}

          {/* Paginação */}
          {filteredQuotes.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-dark-850 px-4 py-3 rounded-2xl border border-white/5 text-xs">
              <div className="flex items-center gap-3 text-gray-400">
                <span>
                  Mostrando{' '}
                  <strong className="text-white font-mono">
                    {startIndex + 1}–{Math.min(startIndex + pageSize, filteredQuotes.length)}
                  </strong>{' '}
                  de <strong className="text-white font-mono">{filteredQuotes.length}</strong>
                </span>
                <span className="text-white/10">|</span>
                <label className="flex items-center gap-1.5">
                  <span>Por página:</span>
                  <select
                    value={pageSize}
                    onChange={e => setPageSize(Number(e.target.value))}
                    className="bg-dark-950 border border-white/10 rounded-lg px-2 py-1 text-white font-mono focus:outline-none focus:border-gold-500 cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-dark-900 border border-white/10 text-gray-300 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>
                <span className="px-3 font-mono text-gray-300">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-dark-900 border border-white/10 text-gray-300 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="hidden sm:inline">Próxima</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Criar / Editar Orçamento */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingQuoteId ? 'Editar Orçamento' : 'Novo Orçamento'}
        subtitle="Agendamento, medidas e anexos do orçamento"
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-gray-300 block mb-1 font-semibold">Nome do Cliente *</label>
              <input
                type="text"
                required
                placeholder="Nome do cliente"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="text-gray-300 block mb-1">Telefone / WhatsApp</label>
              <input
                type="text"
                placeholder="(45) 99999-9999"
                value={clientPhone}
                onChange={e => setClientPhone(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-gray-300 block mb-1 font-semibold">Data *</label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={e => setScheduledDate(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="text-gray-300 block mb-1">Horário</label>
              <input
                type="time"
                value={scheduledTime}
                onChange={e => setScheduledTime(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="text-gray-300 block mb-1">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as QuoteStatus)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500 cursor-pointer"
              >
                <option value="agendado">Agendado</option>
                <option value="enviado">Enviado</option>
                <option value="aprovado">Aprovado</option>
                <option value="recusado">Recusado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="text-gray-300 block mb-1">Endereço / Local</label>
              <input
                type="text"
                placeholder="Rua, número e bairro"
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="text-gray-300 block mb-1">Cidade</label>
              <input
                type="text"
                placeholder="Foz do Iguaçu"
                value={city}
                onChange={e => setCity(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="text-gray-300 block mb-1">UF</label>
              <select
                value={stateUf}
                onChange={e => setStateUf(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500 cursor-pointer"
              >
                {BRAZIL_STATES.map(uf => (
                  <option key={uf} value={uf}>{uf}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-gray-300 block mb-1 font-semibold">
              Descrição do Serviço / Medidas
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Cobertura metálica — 3 telhas de 5x1m + calha + rufo"
              value={serviceDescription}
              onChange={e => setServiceDescription(e.target.value)}
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-gray-300 block mb-1">Valor Estimado (R$) (opcional)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Ex: 4500"
                value={estimatedValue}
                onChange={e => setEstimatedValue(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="text-gray-300 block mb-1">Observações</label>
              <input
                type="text"
                placeholder="Ex: Cliente quer cor grafite, retornar na sexta"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          {/* Anexar Foto do Desenho no Papel / Croqui */}
          <div className="bg-dark-900/70 p-3.5 rounded-xl border border-gold-500/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-gold-400 font-bold uppercase tracking-wider text-[11px] block">
                  Fotos & Anexos ({attachments.length}/{MAX_ATTACHMENTS})
                </span>
                <span className="text-[10px] text-gray-400">
                  Anexe fotos de medidas, rascunhos ou do local.
                </span>
              </div>

              {attachments.length < MAX_ATTACHMENTS && (
                <div className="flex items-center gap-2">
                  {isTouchDevice ? (
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-600 text-black font-bold cursor-pointer transition-colors">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Tirar foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleFileInput}
                      />
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-600 text-black font-bold cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Tirar foto</span>
                    </button>
                  )}

                  <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-800 hover:bg-dark-750 text-gold-400 border border-gold-500/30 font-bold cursor-pointer transition-colors">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Galeria</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileInput}
                    />
                  </label>
                </div>
              )}
            </div>

            {photoLoading && (
              <div className="text-center py-2 text-gold-400 font-semibold">
                Processando foto...
              </div>
            )}

            {attachments.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {attachments.map(att => (
                  <div
                    key={att.id}
                    className="bg-dark-950 border border-white/10 rounded-xl p-2 flex items-start gap-2.5"
                  >
                    <img
                      src={att.dataUrl}
                      alt="Anexo do orçamento"
                      onClick={() =>
                        setLightboxImage({
                          url: att.dataUrl,
                          caption: att.caption,
                          title: clientName || 'Desenho do Orçamento'
                        })
                      }
                      className="w-16 h-16 object-cover rounded-lg border border-white/10 shrink-0 cursor-zoom-in"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        type="text"
                        placeholder="Legenda (ex: Medidas da cobertura)"
                        value={att.caption || ''}
                        onChange={e => handleUpdateCaption(att.id, e.target.value)}
                        className="w-full bg-dark-900 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white placeholder-gray-500 focus:outline-none focus:border-gold-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-gold-500 hover:bg-gold-600 text-black font-bold px-6 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
              <span>{editingQuoteId ? 'Salvar Alterações' : 'Salvar Orçamento'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Webcam (desktop/notebook) */}
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleAddPhotoFile}
      />

      {/* Lightbox Ampliado via Portal */}
      {lightboxImage &&
        createPortal(
          <div
            data-modal-open="true"
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setLightboxImage(null)}
          >
            <div
              className="relative bg-dark-900 border border-gold-500/40 rounded-2xl p-3 sm:p-4 shadow-2xl max-w-3xl w-full"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-white/10">
                <div className="min-w-0">
                  <span className="text-sm font-bold text-white block truncate">{lightboxImage.title}</span>
                  {lightboxImage.caption && (
                    <span className="text-xs text-gold-400 block truncate">{lightboxImage.caption}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Fechar imagem ampliada"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-dark-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="w-full max-h-[75vh] overflow-auto rounded-xl bg-black border border-white/10 flex items-center justify-center">
                <img
                  src={lightboxImage.url}
                  alt={lightboxImage.caption || 'Desenho ampliado'}
                  className="max-w-full max-h-[74vh] object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

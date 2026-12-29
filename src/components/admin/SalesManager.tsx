import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Calendar, 
  Clock, 
  MapPin, 
  Phone, 
  Users, 
  Printer, 
  FileText, 
  CheckCircle2, 
  DollarSign, 
  Edit3, 
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Coins,
  AlertCircle,
  HardHat,
  Camera,
  X,
  List,
  LayoutGrid,
  Package,
  Wrench,
  ChevronDown,
  ChevronUp,
  Check,
  ArrowUpDown
} from 'lucide-react';
import { useModBox } from '../../context/ModBoxContext';
import { SaleOrder, ProductionStatus, CashFlowCategory, ProjectExpense, Collaborator, ProjectPhoto, MaterialStatus } from '../../types';
import { Modal } from '../common/Modal';
import { PRODUCTION_STAGES_CONFIG } from '../../data/mockData';

const MATERIAL_STATUS_CONFIG: Record<MaterialStatus, { label: string; next: MaterialStatus; badgeClass: string; dotClass: string }> = {
  nao_pedido: {
    label: 'Não pedido',
    next: 'pedido',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25',
    dotClass: 'bg-rose-400'
  },
  pedido: {
    label: 'Pedido',
    next: 'recebido',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25',
    dotClass: 'bg-amber-400'
  },
  recebido: {
    label: 'Recebido',
    next: 'nao_pedido',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25',
    dotClass: 'bg-emerald-400'
  }
};

const PRESET_PENDING_ITEMS = [
  'Calha',
  'Rufo',
  'Telhas',
  'Parafusos / Fixação',
  'Estrutura / Perfis',
  'Pintura / Acabamento',
  'Elétrica',
  'Hidráulica',
  'Portas / Janelas',
  'Vedação / Silicone'
];

const BRAZIL_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  materia_prima: 'Matéria-Prima / Aço Corten',
  serralheria: 'Serralheria & Ferragens',
  eletrica_hidraulica: 'Elétrica & Hidráulica',
  mao_de_obra_montagem: 'Mão de Obra / Diária Extra',
  transporte_munck: 'Frete & Caminhão Munck',
  administrativo: 'Administrativo & Licenças',
  outros: 'Outros Custos / Suprimentos',
  venda_conteiner: 'Venda de Produto (Modular / Cobertura / Estrutura)',
  locacao: 'Locação'
};

export const SalesManager: React.FC = () => {
  const { 
    sales, 
    containers, 
    collaborators, 
    addSale, 
    updateSale, 
    updateSaleStatus, 
    deleteSale,
    addProjectExpense,
    deleteProjectExpense,
    deleteProjectPhoto
  } = useModBox();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('em_andamento');
  const [sortBy, setSortBy] = useState<'montagem_desc' | 'montagem_asc' | 'recentes'>('montagem_desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [viewMode, setViewMode] = useState<'resumo' | 'completo'>('resumo');
  const [expandedSaleIds, setExpandedSaleIds] = useState<Record<string, boolean>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSaleForOS, setSelectedSaleForOS] = useState<SaleOrder | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortBy, pageSize]);

  // Modal rápido de Material & Pendências da Obra
  const [pendenciesSaleId, setPendenciesSaleId] = useState<string | null>(null);
  const pendenciesSale = sales.find(s => s.id === pendenciesSaleId) || null;
  const [editMaterialStatus, setEditMaterialStatus] = useState<MaterialStatus>('nao_pedido');
  const [editPendingItems, setEditPendingItems] = useState<string[]>([]);
  const [editPendingNotes, setEditPendingNotes] = useState<string>('');
  const [customPendingInput, setCustomPendingInput] = useState<string>('');

  const openPendenciesModal = (sale: SaleOrder) => {
    setPendenciesSaleId(sale.id);
    setEditMaterialStatus(sale.materialStatus || 'nao_pedido');
    setEditPendingItems(sale.pendingItems || []);
    setEditPendingNotes(sale.pendingNotes || '');
    setCustomPendingInput('');
  };

  const toggleEditPendingItem = (item: string) => {
    setEditPendingItems(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const handleAddCustomPendingItem = () => {
    const trimmed = customPendingInput.trim();
    if (!trimmed) return;
    if (!editPendingItems.some(i => i.toLowerCase() === trimmed.toLowerCase())) {
      setEditPendingItems(prev => [...prev, trimmed]);
    }
    setCustomPendingInput('');
  };

  const handleSavePendencies = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendenciesSaleId) return;
    const trimmedCustom = customPendingInput.trim();
    const finalItems =
      trimmedCustom && !editPendingItems.some(i => i.toLowerCase() === trimmedCustom.toLowerCase())
        ? [...editPendingItems, trimmedCustom]
        : editPendingItems;

    updateSale(pendenciesSaleId, {
      materialStatus: editMaterialStatus,
      pendingItems: finalItems,
      pendingNotes: editPendingNotes.trim()
    });
    setPendenciesSaleId(null);
  };

  const handleCycleMaterialStatus = (sale: SaleOrder) => {
    const current: MaterialStatus = sale.materialStatus || 'nao_pedido';
    const next = MATERIAL_STATUS_CONFIG[current].next;
    updateSale(sale.id, { materialStatus: next });
  };

  const toggleExpandSale = (saleId: string) => {
    setExpandedSaleIds(prev => ({ ...prev, [saleId]: !prev[saleId] }));
  };

  const handlePrintOS = (sale: SaleOrder) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor, permita pop-ups no navegador para gerar o PDF da Ordem de Serviço.');
      return;
    }

    const assignedCols = collaborators.filter(c => sale.assignedCollaboratorIds.includes(c.id));
    const teamLabel = assignedCols.length > 0
      ? assignedCols.map(c => c.name).join(', ')
      : 'A definir';

    const linkedModel = containers.find(c => c.id === sale.containerModelId);
    const dims = sale.customDimensions || linkedModel?.dimensions;
    const dimsLabel = dims
      ? `${dims.length}m × ${dims.width}m × ${dims.height}m`
      : '';

    const startDateFmt = new Date(sale.schedule.scheduledDate + 'T00:00:00').toLocaleDateString('pt-BR');
    const endDateFmt = sale.schedule.endDate && sale.schedule.endDate !== sale.schedule.scheduledDate
      ? ` até ${new Date(sale.schedule.endDate + 'T00:00:00').toLocaleDateString('pt-BR')}`
      : '';
    const durationDays = sale.schedule.estimatedDurationDays || 1;
    const emittedAt = new Date().toLocaleString('pt-BR');
    const logoUrl = `${window.location.origin}/modbox_logo_dourado.png`;

    const streetLine = [sale.installationAddress.street, sale.installationAddress.number]
      .filter(v => v && v !== '-')
      .join(', ') || 'Não informado';
    const complementSuffix = sale.installationAddress.complement ? ` (${sale.installationAddress.complement})` : '';
    const cityState = [sale.installationAddress.city, sale.installationAddress.state]
      .filter(v => v && v !== '-')
      .join('/');
    const neighborhoodLine = [sale.installationAddress.neighborhood, cityState]
      .filter(v => v && v !== '-')
      .join(' - ');
    const cepSuffix = sale.installationAddress.zipCode && sale.installationAddress.zipCode !== '-'
      ? ` • CEP ${sale.installationAddress.zipCode}`
      : '';

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Ordem de Serviço ${sale.orderNumber} — ${sale.client.name}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #111827;
            background: #ffffff;
            font-size: 11px;
            line-height: 1.45;
          }
          .report-header {
            background-color: #0d0d11;
            color: #ffffff;
            padding: 18px 24px;
            border-radius: 10px 10px 0 0;
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .brand-logo {
            height: 48px;
            width: auto;
            object-fit: contain;
          }
          .header-meta {
            text-align: right;
          }
          .header-title {
            font-size: 11px;
            font-weight: 600;
            color: #e5e7eb;
            text-transform: uppercase;
            letter-spacing: 1.2px;
          }
          .header-order {
            font-size: 13px;
            font-weight: 800;
            color: #eab308;
            font-family: Consolas, Monaco, monospace;
            margin-top: 3px;
          }
          .header-emitted {
            font-size: 9px;
            color: #9ca3af;
            margin-top: 2px;
          }
          .yellow-divider {
            width: 100%;
            height: 5px;
            background: linear-gradient(90deg, #eab308 0%, #facc15 50%, #ca8a04 100%);
            background-color: #eab308;
            margin-bottom: 18px;
          }
          .meta-bar {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 14px;
          }
          .meta-card {
            border: 1px solid #e5e7eb;
            background: #f9fafb;
            border-radius: 8px;
            padding: 10px 14px;
          }
          .meta-card.highlight {
            border-color: #eab308;
            background: #fefce8;
          }
          .label {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            color: #6b7280;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }
          .value {
            font-size: 12px;
            font-weight: 700;
            color: #111827;
          }
          .subvalue {
            font-size: 10px;
            color: #4b5563;
            margin-top: 2px;
          }
          .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 14px;
          }
          .box {
            border: 1px solid #e5e7eb;
            background: #f9fafb;
            border-radius: 8px;
            padding: 12px 14px;
          }
          .box-title {
            font-size: 9.5px;
            font-weight: 800;
            text-transform: uppercase;
            color: #a16207;
            letter-spacing: 0.6px;
            margin-bottom: 6px;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 4px;
          }
          .client-name {
            font-size: 13px;
            font-weight: 800;
            color: #111827;
            margin-bottom: 3px;
          }
          .section-box {
            border: 1px solid #e5e7eb;
            background: #ffffff;
            border-radius: 8px;
            padding: 12px 14px;
            margin-bottom: 14px;
          }
          .tag-list {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 6px;
          }
          .tag {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 700;
            background: #fef9c3;
            color: #854d0e;
            border: 1px solid #fde047;
          }
          .checklist-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px 18px;
            margin-top: 8px;
          }
          .check-item {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 11px;
            color: #1f2937;
          }
          .checkbox {
            width: 14px;
            height: 14px;
            border: 1.5px solid #374151;
            border-radius: 3px;
            flex-shrink: 0;
          }
          .notes-lines {
            margin-top: 8px;
          }
          .note-line {
            border-bottom: 1px dashed #d1d5db;
            height: 24px;
          }
          .signatures {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 36px;
            margin-top: 48px;
            padding: 0 12px;
          }
          .sig-block {
            text-align: center;
          }
          .sig-line {
            border-top: 1px solid #374151;
            padding-top: 6px;
            font-size: 10.5px;
            font-weight: 700;
            color: #111827;
          }
          .sig-sub {
            font-size: 9.5px;
            color: #6b7280;
            margin-top: 2px;
          }
          .report-footer {
            margin-top: 34px;
            padding-top: 10px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            font-size: 9px;
            color: #6b7280;
          }
        </style>
      </head>
      <body>
        <!-- Cabeçalho com Logotipo da ModBox -->
        <header class="report-header">
          <img id="modbox-logo" src="${logoUrl}" alt="ModBox Logo" class="brand-logo" />
          <div class="header-meta">
            <div class="header-title">Ordem de Serviço</div>
            <div class="header-order">${sale.orderNumber}</div>
            <div class="header-emitted">Emitido em: ${emittedAt}</div>
          </div>
        </header>

        <!-- Linha Amarela Logo Abaixo -->
        <div class="yellow-divider"></div>

        <!-- Agendamento & Equipe -->
        <section class="meta-bar">
          <div class="meta-card highlight">
            <div class="label">Data de Montagem</div>
            <div class="value">${startDateFmt}${endDateFmt}</div>
            <div class="subvalue">Horário: ${sale.schedule.scheduledTime} • Previsão: ${durationDays} ${durationDays === 1 ? 'dia' : 'dias'}</div>
          </div>
          <div class="meta-card">
            <div class="label">Equipe Responsável</div>
            <div class="value">${teamLabel}</div>
          </div>
        </section>

        <!-- Cliente e Local -->
        <section class="grid-2">
          <div class="box">
            <div class="box-title">Dados do Cliente</div>
            <div class="client-name">${sale.client.name}</div>
            <div class="subvalue"><strong>CPF/CNPJ:</strong> ${sale.client.document && sale.client.document !== '-' ? sale.client.document : 'Não informado'}</div>
            <div class="subvalue"><strong>Telefone:</strong> ${sale.client.phone && sale.client.phone !== '-' ? sale.client.phone : 'Não informado'}</div>
          </div>

          <div class="box">
            <div class="box-title">Local da Montagem</div>
            <div class="value">${streetLine}${complementSuffix}</div>
            ${neighborhoodLine || cepSuffix ? `<div class="subvalue">${neighborhoodLine}${cepSuffix}</div>` : ''}
            ${sale.installationAddress.landmark ? `<div class="subvalue" style="color: #854d0e; margin-top: 4px;"><strong>Referência / Acesso:</strong> ${sale.installationAddress.landmark}</div>` : ''}
          </div>
        </section>

        <!-- Serviço / Produto -->
        <section class="section-box">
          <div class="box-title">Serviço / Produto</div>
          <div class="client-name" style="font-size: 12.5px;">${sale.containerName}</div>
          ${dimsLabel ? `<div class="subvalue"><strong>Dimensões:</strong> ${dimsLabel}</div>` : ''}
          ${sale.customizations.length > 0 ? `
            <div class="subvalue" style="margin-top: 4px;"><strong>Opcionais / Personalizações:</strong></div>
            <div class="tag-list">
              ${sale.customizations.map(c => `<span class="tag">${c}</span>`).join('')}
            </div>
          ` : ''}
        </section>

        <!-- Conferência de Entrega -->
        <section class="section-box">
          <div class="box-title">Conferência de Entrega</div>
          <div class="checklist-grid">
            <div class="check-item"><span class="checkbox"></span><span>Estrutura instalada e alinhada</span></div>
            <div class="check-item"><span class="checkbox"></span><span>Fixação e vedação conferidas</span></div>
            <div class="check-item"><span class="checkbox"></span><span>Acabamento e limpeza do local</span></div>
            <div class="check-item"><span class="checkbox"></span><span>Serviço conferido e aprovado pelo cliente</span></div>
          </div>

          <div style="margin-top: 16px;">
            <div class="label">Observações de Campo</div>
            <div class="notes-lines">
              <div class="note-line"></div>
              <div class="note-line"></div>
              <div class="note-line"></div>
            </div>
          </div>
        </section>

        <!-- Assinaturas -->
        <section class="signatures">
          <div class="sig-block">
            <div class="sig-line">Responsável pela Montagem</div>
            <div class="sig-sub">ModBox</div>
          </div>
          <div class="sig-block">
            <div class="sig-line">Cliente</div>
            <div class="sig-sub">${sale.client.name}</div>
          </div>
        </section>

        <footer class="report-footer">
          <span>MODBOX CONTÊINERES MODERNOS E COBERTURAS METÁLICAS</span>
          <span>Ordem de Serviço • ${sale.orderNumber}</span>
        </footer>

        <script>
          (function() {
            var img = document.getElementById('modbox-logo');
            var printed = false;
            function triggerPrint() {
              if (printed) return;
              printed = true;
              setTimeout(function() {
                window.focus();
                window.print();
              }, 150);
            }
            if (img && !img.complete) {
              img.onload = triggerPrint;
              img.onerror = triggerPrint;
              setTimeout(triggerPrint, 1000);
            } else {
              triggerPrint();
            }
          })();
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Form State
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);

  // Client Data
  const [clientName, setClientName] = useState('');
  const [clientDoc, setClientDoc] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');

  // Address
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('PR');
  const [zipCode, setZipCode] = useState('');
  const [landmark, setLandmark] = useState('');

  // Container & Customizations
  const [selectedContainerId, setSelectedContainerId] = useState<string>(containers[0]?.id || '');
  const [customNotes, setCustomNotes] = useState('');

  // Financials
  const [totalAmount, setTotalAmount] = useState<number>(45000);
  const [downPayment, setDownPayment] = useState<number>(22500);
  const [productionCost, setProductionCost] = useState<number>(28000);
  const [paymentMethod, setPaymentMethod] = useState('PIX (50% entrada + 50% na montagem)');
  const [paymentStatus, setPaymentStatus] = useState<'pago' | 'parcial' | 'pendente'>('parcial');

  // Centro de Custos da Obra
  const [selectedSaleForCostsId, setSelectedSaleForCostsId] = useState<string | null>(null);
  const selectedSaleForCosts = sales.find(s => s.id === selectedSaleForCostsId) || null;

  // Admin photo lightbox
  const [adminLightbox, setAdminLightbox] = useState<ProjectPhoto | null>(null);

  // Form de Lançamento de Custos na Obra
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseCategory, setExpenseCategory] = useState<CashFlowCategory>('materia_prima');
  const [expenseDate, setExpenseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [expenseNotes, setExpenseNotes] = useState('');

  // Schedule & Collaborators
  const [scheduledDate, setScheduledDate] = useState<string>(
    new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
  );
  const [scheduledTime, setScheduledTime] = useState<string>('08:30');
  const [estimatedDurationDays, setEstimatedDurationDays] = useState<number>(1);
  const [selectedCollabIds, setSelectedCollabIds] = useState<string[]>(['col-01', 'col-02']);
  const [collabDaysOverride, setCollabDaysOverride] = useState<Record<string, number>>({});

  const handleContainerChange = (cntId: string) => {
    setSelectedContainerId(cntId);
    const cnt = containers.find(c => c.id === cntId);
    if (cnt) {
      setTotalAmount(cnt.suggestedPrice);
      setDownPayment(Math.round(cnt.suggestedPrice * 0.5));
      setProductionCost(cnt.baseCost);
    }
  };

  const openNewSaleModal = () => {
    setEditingSaleId(null);
    setClientName('');
    setClientDoc('');
    setClientPhone('');
    setClientEmail('');
    setStreet('');
    setNumber('');
    setComplement('');
    setNeighborhood('');
    setCity('');
    setState('PR');
    setZipCode('');
    setLandmark('');
    const defaultCnt = containers[0];
    if (defaultCnt) {
      setSelectedContainerId(defaultCnt.id);
      setTotalAmount(defaultCnt.suggestedPrice);
      setDownPayment(Math.round(defaultCnt.suggestedPrice * 0.5));
      setProductionCost(defaultCnt.baseCost);
    }
    setCustomNotes('');
    setPaymentMethod('PIX (50% entrada + 50% na entrega)');
    setPaymentStatus('parcial');
    setScheduledDate(new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]);
    setScheduledTime('08:30');
    setEstimatedDurationDays(1);
    setSelectedCollabIds(['col-01', 'col-02']);
    setIsModalOpen(true);
  };

  const openEditSaleModal = (sale: SaleOrder) => {
    setEditingSaleId(sale.id);
    setClientName(sale.client.name);
    setClientDoc(sale.client.document);
    setClientPhone(sale.client.phone);
    setClientEmail(sale.client.email);
    setStreet(sale.installationAddress.street);
    setNumber(sale.installationAddress.number);
    setComplement(sale.installationAddress.complement || '');
    setNeighborhood(sale.installationAddress.neighborhood);
    setCity(sale.installationAddress.city);
    setState(sale.installationAddress.state);
    setZipCode(sale.installationAddress.zipCode);
    setLandmark(sale.installationAddress.landmark || '');
    setSelectedContainerId(sale.containerModelId);
    setCustomNotes(sale.customizations.join(', '));
    setTotalAmount(sale.financials.totalAmount);
    setDownPayment(sale.financials.downPayment);
    setProductionCost(sale.financials.productionCost);
    setPaymentMethod(sale.financials.paymentMethod);
    setPaymentStatus(sale.financials.paymentStatus);
    setScheduledDate(sale.schedule.scheduledDate);
    setScheduledTime(sale.schedule.scheduledTime);
    setEstimatedDurationDays(sale.schedule.estimatedDurationDays || 1);
    setSelectedCollabIds(sale.assignedCollaboratorIds);
    setIsModalOpen(true);
  };

  const toggleCollaboratorSelection = (colId: string) => {
    if (selectedCollabIds.includes(colId)) {
      setSelectedCollabIds(selectedCollabIds.filter(id => id !== colId));
    } else {
      setSelectedCollabIds([...selectedCollabIds, colId]);
    }
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSaleForCostsId || !expenseDesc.trim() || !expenseAmount) return;

    addProjectExpense(selectedSaleForCostsId, {
      description: expenseDesc.trim(),
      amount: parseFloat(expenseAmount),
      category: expenseCategory,
      date: expenseDate,
      notes: expenseNotes.trim() || undefined
    });

    setExpenseDesc('');
    setExpenseAmount('');
    setExpenseNotes('');
  };

  const handleLaunchCollabDailyRate = (saleId: string, collab: Collaborator, days: number) => {
    const isMensal = collab.paymentModel === 'mensal';
    const rate = isMensal ? (collab.extraRate || collab.dailyRate || 150) : (collab.dailyRate || 280);
    const amount = rate * days;
    const targetSale = sales.find(s => s.id === saleId);
    const date = targetSale?.schedule?.scheduledDate || new Date().toISOString().split('T')[0];

    addProjectExpense(saleId, {
      description: isMensal
        ? `Valor Extra / Viagem (${days}x) — ${collab.name}`
        : `Diária de Montagem (${days}x) — ${collab.name}`,
      amount,
      category: 'mao_de_obra_montagem',
      date,
      notes: isMensal
        ? `Mensalista — ${days} dia(s) extra/viagem a ${formatCurrency(rate)}/dia. Função: ${collab.role}.`
        : `${days} dia(s) a ${formatCurrency(rate)}/dia. Função: ${collab.role}.`,
      collaboratorId: collab.id,
      daysCount: days
    });
  };

  const handleLaunchAllCollabsDailyRates = (
    saleId: string, 
    collabsToLaunch: Array<{ collab: Collaborator; days: number }>
  ) => {
    const targetSale = sales.find(s => s.id === saleId);
    const date = targetSale?.schedule?.scheduledDate || new Date().toISOString().split('T')[0];

    collabsToLaunch.forEach(({ collab, days }) => {
      const isMensal = collab.paymentModel === 'mensal';
      const rate = isMensal ? (collab.extraRate || collab.dailyRate || 150) : (collab.dailyRate || 280);
      const amount = rate * days;
      addProjectExpense(saleId, {
        description: isMensal
          ? `Valor Extra / Viagem (${days}x) — ${collab.name}`
          : `Diária de Montagem (${days}x) — ${collab.name}`,
        amount,
        category: 'mao_de_obra_montagem',
        date,
        notes: isMensal
          ? `Mensalista — ${days} dia(s) extra/viagem a ${formatCurrency(rate)}/dia. Função: ${collab.role}.`
          : `${days} dia(s) a ${formatCurrency(rate)}/dia. Função: ${collab.role}.`,
        collaboratorId: collab.id,
        daysCount: days
      });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const container = containers.find(c => c.id === selectedContainerId);
    const containerName = container ? container.name : 'Produto ModBox';
    const productType = container?.productType || 'modular';
    const balanceDue = Math.max(0, totalAmount - downPayment);
    const grossProfit = totalAmount - productionCost;

    const calcEndDate = (start: string, days: number) => {
      const d = new Date(start + 'T00:00:00');
      d.setDate(d.getDate() + (days - 1));
      return d.toISOString().split('T')[0];
    };

    const salePayload = {
      client: {
        name: clientName,
        document: clientDoc,
        phone: clientPhone,
        email: clientEmail
      },
      installationAddress: {
        street,
        number,
        complement,
        neighborhood,
        city,
        state,
        zipCode,
        landmark
      },
      containerModelId: selectedContainerId,
      containerName,
      customizations: customNotes ? customNotes.split(',').map(s => s.trim()) : [],
      financials: {
        totalAmount: Number(totalAmount),
        downPayment: Number(downPayment),
        balanceDue,
        paymentMethod,
        paymentStatus,
        productionCost: Number(productionCost),
        grossProfit
      },
      schedule: {
        scheduledDate,
        scheduledTime,
        estimatedDurationHours: estimatedDurationDays * 8,
        estimatedDurationDays: Number(estimatedDurationDays),
        endDate: calcEndDate(scheduledDate, Number(estimatedDurationDays))
      },
      assignedCollaboratorIds: selectedCollabIds,
      status: 'projeto_aprovado' as ProductionStatus,
      checklist: {
        'nivelamento_sapatas': false,
        'descarregamento_munck': false,
        'fixacao_estrutural': false,
        'conexao_eletrica_geral': false,
        'ligacao_hidraulica_esgoto': false,
        'vedacao_silicone_pu': false,
        'limpeza_e_higienizacao': false,
        'termo_entrega_assinado': false
      },
      notes: []
    };

    if (editingSaleId) {
      const existing = sales.find(s => s.id === editingSaleId);
      updateSale(editingSaleId, {
        ...salePayload,
        status: existing?.status || salePayload.status,
        checklist: existing?.checklist || salePayload.checklist,
        notes: existing?.notes || salePayload.notes,
        expenses: existing?.expenses || [],
        photos: existing?.photos || [],
        materialStatus: existing?.materialStatus || 'nao_pedido',
        pendingItems: existing?.pendingItems || [],
        pendingNotes: existing?.pendingNotes || ''
      });
    } else {
      addSale({
        ...salePayload,
        materialStatus: 'nao_pedido',
        pendingItems: [],
        pendingNotes: ''
      });
    }
    setIsModalOpen(false);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const getSaleSortTimestamp = (sale: SaleOrder): number => {
    const idMatch = sale.id.match(/(\d{12,})/);
    if (idMatch) return Number(idMatch[1]);
    return new Date((sale.createdAt || '1970-01-01') + 'T00:00:00').getTime();
  };

  const filteredSales = sales
    .filter(s => {
      const term = searchTerm.toLowerCase();
      const matchesSearch = s.orderNumber.toLowerCase().includes(term) ||
                            s.client.name.toLowerCase().includes(term) ||
                            s.containerName.toLowerCase().includes(term) ||
                            s.installationAddress.city.toLowerCase().includes(term) ||
                            (s.pendingItems || []).some(item => item.toLowerCase().includes(term)) ||
                            (s.pendingNotes || '').toLowerCase().includes(term);

      const hasPendencies = (s.pendingItems?.length || 0) > 0 || Boolean(s.pendingNotes?.trim());
      const isMaterialPending = (s.materialStatus || 'nao_pedido') !== 'recebido' && s.status !== 'concluido';

      const matchesStatus =
        statusFilter === 'todos'
          ? true
          : statusFilter === 'em_andamento'
            ? s.status !== 'concluido'
            : statusFilter === 'pendencias'
              ? hasPendencies
              : statusFilter === 'material_pendente'
                ? isMaterialPending
                : s.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'montagem_desc') {
        const da = a.schedule?.scheduledDate || '0000-00-00';
        const db = b.schedule?.scheduledDate || '0000-00-00';
        const cmp = db.localeCompare(da);
        return cmp !== 0 ? cmp : getSaleSortTimestamp(b) - getSaleSortTimestamp(a);
      }
      if (sortBy === 'montagem_asc') {
        const da = a.schedule?.scheduledDate || '9999-12-31';
        const db = b.schedule?.scheduledDate || '9999-12-31';
        const cmp = da.localeCompare(db);
        return cmp !== 0 ? cmp : getSaleSortTimestamp(a) - getSaleSortTimestamp(b);
      }
      const dateCompare = (b.createdAt || '').localeCompare(a.createdAt || '');
      if (dateCompare !== 0) return dateCompare;
      return getSaleSortTimestamp(b) - getSaleSortTimestamp(a);
    });

  const inProgressCount = sales.filter(s => s.status !== 'concluido').length;
  const pendingDetailCount = sales.filter(
    s => (s.pendingItems?.length || 0) > 0 || Boolean(s.pendingNotes?.trim())
  ).length;
  const materialPendingCount = sales.filter(
    s => (s.materialStatus || 'nao_pedido') !== 'recebido' && s.status !== 'concluido'
  ).length;

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedSales = filteredSales.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dark-850 p-4 sm:p-6 rounded-2xl border border-white/5">
        <div>
          <h2 className="text-2xl font-bold text-white">Vendas e Cronograma de Montagens</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            Clientes, produtos, equipes e valores recebidos.
          </p>
        </div>

        <button
          onClick={openNewSaleModal}
          className="flex items-center gap-2 bg-gold-500 hover:bg-gold-600 text-black font-bold px-4 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Cadastrar Nova Venda</span>
        </button>
      </div>

      {/* Filter, Search and View Mode Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por cliente, pedido, cidade ou pendência (ex: calha)..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-dark-850 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold-500/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
            {/* Ordenação */}
            <div className="flex items-center gap-1.5 bg-dark-850 px-2.5 py-1.5 rounded-xl border border-white/10 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-gold-400 shrink-0" />
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'montagem_desc' | 'montagem_asc' | 'recentes')}
                className="bg-transparent text-gray-200 font-semibold focus:outline-none cursor-pointer"
                title="Ordenar pedidos"
              >
                <option value="montagem_desc" className="bg-dark-900">Montagem (mais recente)</option>
                <option value="montagem_asc" className="bg-dark-900">Montagem (mais antiga)</option>
                <option value="recentes" className="bg-dark-900">Últimos cadastrados</option>
              </select>
            </div>

            {/* Alternador Lista Resumida vs Cards Completos */}
            <div className="flex items-center bg-dark-850 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('resumo')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'resumo'
                    ? 'bg-gold-500 text-black shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Lista Resumida</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('completo')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'completo'
                    ? 'bg-gold-500 text-black shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards Completos</span>
              </button>
            </div>
          </div>
        </div>

        {/* Status & Quick Operational Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setStatusFilter('em_andamento')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === 'em_andamento' ? 'bg-gold-500 text-black font-bold' : 'bg-dark-850 text-gray-400 hover:text-white border border-white/5'
            }`}
          >
            Em Andamento ({inProgressCount})
          </button>
          <button
            onClick={() => setStatusFilter('material_pendente')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === 'material_pendente' ? 'bg-amber-500 text-black font-bold' : 'bg-dark-850 text-amber-300/90 hover:text-white border border-amber-500/20'
            }`}
          >
            Material Pendente ({materialPendingCount})
          </button>
          <button
            onClick={() => setStatusFilter('pendencias')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === 'pendencias' ? 'bg-rose-500 text-white font-bold' : 'bg-dark-850 text-rose-300/90 hover:text-white border border-rose-500/20'
            }`}
          >
            Com Pendências ({pendingDetailCount})
          </button>
          <button
            onClick={() => setStatusFilter('montagem_local')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === 'montagem_local' ? 'bg-gold-500 text-black font-bold' : 'bg-dark-850 text-gray-400 hover:text-white border border-white/5'
            }`}
          >
            Em Montagem ({sales.filter(s => s.status === 'montagem_local').length})
          </button>
          <button
            onClick={() => setStatusFilter('concluido')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === 'concluido' ? 'bg-emerald-500 text-black font-bold' : 'bg-dark-850 text-gray-400 hover:text-white border border-white/5'
            }`}
          >
            Entregues ({sales.filter(s => s.status === 'concluido').length})
          </button>
          <button
            onClick={() => setStatusFilter('todos')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === 'todos' ? 'bg-gold-500 text-black font-bold' : 'bg-dark-850 text-gray-400 hover:text-white border border-white/5'
            }`}
          >
            Todas ({sales.length})
          </button>
        </div>
      </div>

      {/* Sales Orders List */}
      {filteredSales.length === 0 ? (
        <div className="bg-dark-850 border border-white/5 rounded-2xl p-10 text-center text-sm text-gray-400">
          Nenhum pedido encontrado para os filtros selecionados.
        </div>
      ) : viewMode === 'resumo' ? (
        /* Visão Lista Resumida (Operacional para o dia a dia) */
        <div className="bg-dark-850 border border-white/5 rounded-2xl overflow-hidden divide-y divide-white/5">
          {/* Cabeçalho da Lista (Desktop) */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-2.5 bg-dark-900/80 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            <div className="col-span-3">Pedido / Cliente</div>
            <div className="col-span-2">Status da Obra</div>
            <div className="col-span-2">Material</div>
            <div className="col-span-3">Pendências / Detalhes</div>
            <div className="col-span-2 text-right">Ações</div>
          </div>

          {paginatedSales.map(sale => {
            const assignedCols = collaborators.filter(c => sale.assignedCollaboratorIds.includes(c.id));
            const stageConfig = PRODUCTION_STAGES_CONFIG.find(st => st.id === sale.status);
            const matStatus: MaterialStatus = sale.materialStatus || 'nao_pedido';
            const matConfig = MATERIAL_STATUS_CONFIG[matStatus];
            const pendingItems = sale.pendingItems || [];
            const pendingNotes = sale.pendingNotes || '';
            const hasPendencies = pendingItems.length > 0 || Boolean(pendingNotes.trim());
            const isExpanded = Boolean(expandedSaleIds[sale.id]);
            const expenses = sale.expenses || [];
            const actualCost = expenses.reduce((sum, e) => sum + e.amount, 0);
            const budgetedCost = sale.financials.productionCost;
            const budgetVariance = budgetedCost - actualCost;
            const isOverBudget = actualCost > budgetedCost;
            const realProfit = sale.financials.totalAmount - actualCost;
            const realMargin = sale.financials.totalAmount > 0 ? (realProfit / sale.financials.totalAmount) * 100 : 0;

            return (
              <div key={sale.id} className="transition-colors">
                {/* Linha Resumida */}
                <div className={`px-4 py-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center hover:bg-dark-800/50 transition-colors ${isExpanded ? 'bg-dark-800/40' : ''}`}>
                  {/* 1. Pedido & Cliente */}
                  <div className="lg:col-span-3 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-extrabold text-gold-400 px-2 py-0.5 rounded-md bg-gold-500/10 border border-gold-500/25 shrink-0">
                        {sale.orderNumber}
                      </span>
                      <span className="font-bold text-white text-sm truncate" title={sale.client.name}>
                        {sale.client.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1.5 truncate">
                      <span className="truncate">{sale.containerName}</span>
                      {sale.installationAddress.city && (
                        <>
                          <span className="text-gray-600">•</span>
                          <span className="shrink-0">
                            {[sale.installationAddress.city, sale.installationAddress.state].filter(Boolean).join('/')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 2. Status da Obra & Data */}
                  <div className="lg:col-span-2 flex lg:flex-col items-center lg:items-start justify-between gap-1">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-gold-500/15 text-gold-300 border border-gold-500/25 truncate max-w-full">
                      {stageConfig?.label || sale.status}
                    </span>
                    <div className="text-[11px] text-gray-400 flex items-center gap-1 font-mono" title="Data agendada da montagem">
                      <Calendar className="w-3 h-3 text-gray-500 shrink-0" />
                      <span>Montagem: {new Date(sale.schedule.scheduledDate + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>

                  {/* 3. Material (3 etapas clicável) */}
                  <div className="lg:col-span-2 flex items-center gap-2">
                    <span className="lg:hidden text-[10px] font-bold uppercase text-gray-500">Material:</span>
                    <button
                      type="button"
                      onClick={() => handleCycleMaterialStatus(sale)}
                      title="Clique para avançar a etapa do material (Não pedido → Pedido → Recebido)"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${matConfig.badgeClass}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${matConfig.dotClass}`} />
                      <span>{matConfig.label}</span>
                    </button>
                  </div>

                  {/* 4. Pendências / Falta Detalhe */}
                  <div className="lg:col-span-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => openPendenciesModal(sale)}
                      className="inline-flex max-w-full text-left group cursor-pointer"
                      title="Clique para marcar pendências (calha, rufo, etc.) ou alterar status do material"
                    >
                      {hasPendencies ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {pendingItems.map((item, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30 group-hover:border-rose-400"
                            >
                              <Wrench className="w-2.5 h-2.5 shrink-0" />
                              <span>Falta: {item}</span>
                            </span>
                          ))}
                          {pendingNotes && (
                            <span className="text-[11px] text-amber-300/90 truncate max-w-full block mt-0.5" title={pendingNotes}>
                              Obs: {pendingNotes}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-dark-900 text-gray-400 border border-white/10 group-hover:border-gold-500/40 group-hover:text-gold-300 transition-colors">
                          <Wrench className="w-3 h-3" />
                          <span>Sem pendências • + Anotar</span>
                        </span>
                      )}
                    </button>
                  </div>

                  {/* 5. Ações Rápidas + Expandir */}
                  <div className="lg:col-span-2 flex items-center justify-between lg:justify-end gap-1.5 pt-2 lg:pt-0 border-t border-white/5 lg:border-t-0">
                    <div className="lg:hidden text-xs font-mono font-bold text-gold-400">
                      {formatCurrency(sale.financials.totalAmount)}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedSaleForCostsId(sale.id)}
                        title={`Custos da Obra (${expenses.length})`}
                        className="p-1.5 text-gray-400 hover:text-gold-400 hover:bg-dark-750 rounded-lg transition-colors cursor-pointer"
                      >
                        <Receipt className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSaleModal(sale)}
                        title="Editar Venda"
                        className="p-1.5 text-gray-400 hover:text-gold-400 hover:bg-dark-750 rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExpandSale(sale.id)}
                        title={isExpanded ? 'Ocultar detalhes' : 'Ver todos os detalhes do pedido'}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          isExpanded
                            ? 'bg-gold-500 text-black border-gold-500'
                            : 'bg-dark-900 text-gray-300 hover:text-white border-white/10 hover:border-gold-500/40'
                        }`}
                      >
                        <span>{isExpanded ? 'Ocultar' : 'Detalhes'}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Detalhes Completos Expansíveis (sem perder nenhuma informação) */}
                {isExpanded && (
                  <div className="px-4 pb-5 pt-2 bg-dark-900/40 border-t border-white/5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
                      <span>
                        Pedido criado em {new Date(sale.createdAt + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSaleForOS(sale)}
                          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-dark-750 hover:bg-dark-700 text-gold-400 border border-gold-500/20 transition-all cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Imprimir OS</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Excluir a venda ${sale.orderNumber}?`)) {
                              deleteSale(sale.id);
                            }
                          }}
                          className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      {/* 1. Cliente */}
                      <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/80 block">
                          Cliente & Contato
                        </span>
                        <div className="font-bold text-sm text-white">{sale.client.name}</div>
                        <div className="text-gray-400 font-mono text-[11px]">Doc: {sale.client.document}</div>
                        <div className="text-gray-300 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-gold-500" />
                          <span>{sale.client.phone}</span>
                        </div>
                        <div className="text-gray-400 truncate">{sale.client.email}</div>
                      </div>

                      {/* 2. Produto */}
                      <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/80 block">
                          Produto & Personalizações
                        </span>
                        <div className="font-bold text-sm text-white">{sale.containerName}</div>
                        {sale.customizations.length > 0 ? (
                          <div className="space-y-1 mt-1">
                            {sale.customizations.map((cust, idx) => (
                              <div key={idx} className="text-gray-300 flex items-center gap-1 text-[11px]">
                                <span className="text-gold-500 font-bold">•</span>
                                <span>{cust}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-500 text-[11px]">Sem opcionais adicionais</span>
                        )}
                      </div>

                      {/* 3. Agenda & Local */}
                      <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/80 block">
                          Agenda & Local de Montagem
                        </span>
                        <div className="font-bold text-sm text-gold-300 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            {new Date(sale.schedule.scheduledDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                            {sale.schedule.endDate && sale.schedule.endDate !== sale.schedule.scheduledDate
                              ? ` até ${new Date(sale.schedule.endDate + 'T00:00:00').toLocaleDateString('pt-BR')} (${sale.schedule.estimatedDurationDays || 1} dias)`
                              : ` (${sale.schedule.estimatedDurationDays || 1} dia)`
                            } às {sale.schedule.scheduledTime}
                          </span>
                        </div>
                        <div className="text-gray-300 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-gold-500 shrink-0 mt-0.5" />
                          <span className="leading-tight">
                            {sale.installationAddress.street}, {sale.installationAddress.number}
                            {sale.installationAddress.complement && ` - ${sale.installationAddress.complement}`}<br />
                            {sale.installationAddress.neighborhood} - {sale.installationAddress.city}/{sale.installationAddress.state}
                          </span>
                        </div>
                        <div className="text-gray-400 text-[11px] pt-1 border-t border-white/5">
                          Equipe escalada: <span className="text-white font-medium">{assignedCols.map(c => c.name.split(' ')[0]).join(', ') || 'A definir'}</span>
                        </div>
                      </div>

                      {/* 4. Valores */}
                      <div className="bg-dark-900 p-3.5 rounded-xl border border-gold-500/20 space-y-1.5 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400 block">
                            Valores da Venda
                          </span>
                          <div className="text-base font-extrabold text-gold-400 font-mono mt-1">
                            {formatCurrency(sale.financials.totalAmount)}
                          </div>
                          <div className="text-[11px] text-gray-300 mt-1">
                            Entrada: <span className="font-mono text-emerald-400">{formatCurrency(sale.financials.downPayment)}</span>
                          </div>
                          <div className="text-[11px] text-gray-400">
                            Saldo restante: <span className="font-mono text-amber-300">{formatCurrency(sale.financials.balanceDue)}</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            sale.financials.paymentStatus === 'pago'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}>
                            {sale.financials.paymentStatus}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            Margem: {formatCurrency(sale.financials.grossProfit)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Centro de Custos */}
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-dark-900/80 p-3.5 rounded-xl border border-gold-500/15">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs">
                        <div className="flex items-center gap-1.5 text-gold-400 font-bold uppercase tracking-wider text-[11px]">
                          <Coins className="w-4 h-4 text-gold-400" />
                          <span>Centro de Custos:</span>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-gray-400">
                            Orçado: <strong className="text-white font-mono">{formatCurrency(budgetedCost)}</strong>
                          </span>
                          <span className="text-gray-400">
                            Gastos Reais: <strong className="text-amber-400 font-mono">{formatCurrency(actualCost)}</strong>
                            <span className="text-[10px] text-gray-400 ml-1">({expenses.length})</span>
                          </span>
                          <span className="text-gray-400">
                            Lucro Real: <strong className={`font-mono font-bold ${realProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {formatCurrency(realProfit)} ({realMargin.toFixed(1)}%)
                            </strong>
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isOverBudget
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}>
                            {isOverBudget
                              ? `Estourou (-${formatCurrency(Math.abs(budgetVariance))})`
                              : `Dentro do orçamento (+${formatCurrency(budgetVariance)})`
                            }
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedSaleForCostsId(sale.id)}
                        className="flex items-center justify-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-black transition-all whitespace-nowrap shadow-sm shrink-0 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Custos da Obra ({expenses.length})</span>
                      </button>
                    </div>

                    {/* Galeria de Fotos da Obra */}
                    {(sale.photos || []).length > 0 && (
                      <div className="pt-2 space-y-2">
                        <div className="flex items-center gap-1.5">
                          <Camera className="w-4 h-4 text-gold-400" />
                          <span className="text-xs font-bold text-gold-400 uppercase tracking-wider">
                            Galeria de Fotos — {(sale.photos || []).length} foto{(sale.photos || []).length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                          {(sale.photos || []).map(photo => (
                            <div key={photo.id} className="relative group">
                              <img
                                src={photo.url}
                                alt={photo.caption || 'Foto da obra'}
                                className="w-full h-24 object-cover rounded-xl border border-white/10 cursor-pointer hover:border-gold-500/50 transition-all"
                                onClick={() => setAdminLightbox(photo)}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm('Excluir esta foto da obra?')) {
                                    deleteProjectPhoto(sale.id, photo.id, photo.storagePath);
                                  }
                                }}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-500"
                                title="Excluir foto"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Sales Orders List Cards (Visão Completa) */
        <div className="space-y-4">
        {paginatedSales.map(sale => {
          const assignedCols = collaborators.filter(c => sale.assignedCollaboratorIds.includes(c.id));
          const stageConfig = PRODUCTION_STAGES_CONFIG.find(st => st.id === sale.status);
          const matStatus: MaterialStatus = sale.materialStatus || 'nao_pedido';
          const matConfig = MATERIAL_STATUS_CONFIG[matStatus];
          const pendingItems = sale.pendingItems || [];
          const pendingNotes = sale.pendingNotes || '';

          return (
            <div
              key={sale.id}
              className="bg-dark-850 border border-white/5 hover:border-gold-500/30 rounded-2xl p-5 transition-all space-y-4"
            >
              {/* Header row: Order #, Status pill, and Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-sm font-extrabold text-gold-400 px-3 py-1 rounded-xl bg-gold-500/10 border border-gold-500/30">
                    {sale.orderNumber}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Status atual:</span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-gold-500/15 text-gold-300 border border-gold-500/30">
                      {stageConfig?.label || sale.status}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">
                    Pedido criado em {new Date(sale.createdAt + 'T00:00:00').toLocaleDateString('pt-BR')}
                  </span>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    onClick={() => setSelectedSaleForOS(sale)}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-dark-750 hover:bg-dark-700 text-gold-400 border border-gold-500/20 transition-all"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir OS</span>
                  </button>
                  <button
                    onClick={() => openEditSaleModal(sale)}
                    className="p-1.5 text-gray-400 hover:text-gold-400 hover:bg-dark-750 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Excluir a venda ${sale.orderNumber}?`)) {
                        deleteSale(sale.id);
                      }
                    }}
                    className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-dark-750 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Main content grid: Client info + Container specs + Assembly info + Financials */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* 1. Cliente */}
                <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/80 block">
                    Cliente & Contato
                  </span>
                  <div className="font-bold text-sm text-white">{sale.client.name}</div>
                  <div className="text-gray-400 font-mono text-[11px]">Doc: {sale.client.document}</div>
                  <div className="text-gray-300 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-gold-500" />
                    <span>{sale.client.phone}</span>
                  </div>
                  <div className="text-gray-400 truncate">{sale.client.email}</div>
                </div>

                {/* 2. Contêiner Contratado */}
                <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/80 block">
                    Produto & Personalizações
                  </span>
                  <div className="font-bold text-sm text-white">{sale.containerName}</div>
                  {sale.customizations.length > 0 ? (
                    <div className="space-y-1 mt-1">
                      {sale.customizations.map((cust, idx) => (
                        <div key={idx} className="text-gray-300 flex items-center gap-1 text-[11px]">
                          <span className="text-gold-500 font-bold">•</span>
                          <span>{cust}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-500 text-[11px]">Sem opcionais adicionais</span>
                  )}
                </div>

                {/* 3. Agendamento & Local da Montagem */}
                <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400/80 block">
                    Agenda & Local de Montagem
                  </span>
                  <div className="font-bold text-sm text-gold-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(sale.schedule.scheduledDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                      {sale.schedule.endDate && sale.schedule.endDate !== sale.schedule.scheduledDate
                        ? ` até ${new Date(sale.schedule.endDate + 'T00:00:00').toLocaleDateString('pt-BR')} (${sale.schedule.estimatedDurationDays || 1} dias)`
                        : ` (${sale.schedule.estimatedDurationDays || 1} dia)`
                      } às {sale.schedule.scheduledTime}
                    </span>
                  </div>
                  <div className="text-gray-300 flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gold-500 shrink-0 mt-0.5" />
                    <span className="leading-tight">
                      {sale.installationAddress.street}, {sale.installationAddress.number}
                      {sale.installationAddress.complement && ` - ${sale.installationAddress.complement}`}<br />
                      {sale.installationAddress.neighborhood} - {sale.installationAddress.city}/{sale.installationAddress.state}
                    </span>
                  </div>
                  <div className="text-gray-400 text-[11px] pt-1 border-t border-white/5">
                    Equipe escalada: <span className="text-white font-medium">{assignedCols.map(c => c.name.split(' ')[0]).join(', ') || 'A definir'}</span>
                  </div>
                </div>

                {/* 4. Valores e Fluxo de Pagamento */}
                <div className="bg-dark-900 p-3.5 rounded-xl border border-gold-500/20 space-y-1.5 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400 block">
                      Valores da Venda
                    </span>
                    <div className="text-base font-extrabold text-gold-400 font-mono mt-1">
                      {formatCurrency(sale.financials.totalAmount)}
                    </div>
                    <div className="text-[11px] text-gray-300 mt-1">
                      Entrada: <span className="font-mono text-emerald-400">{formatCurrency(sale.financials.downPayment)}</span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Saldo restante: <span className="font-mono text-amber-300">{formatCurrency(sale.financials.balanceDue)}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      sale.financials.paymentStatus === 'pago' 
                        ? 'bg-emerald-500/20 text-emerald-300' 
                        : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {sale.financials.paymentStatus}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      Margem: {formatCurrency(sale.financials.grossProfit)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Controle Rápido: Material & Pendências da Obra */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-dark-900/70 px-3.5 py-2.5 rounded-xl border border-white/5 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-gold-400" />
                    <span className="text-[11px] font-bold uppercase text-gray-400">Material:</span>
                    <button
                      type="button"
                      onClick={() => handleCycleMaterialStatus(sale)}
                      title="Clique para avançar a etapa do material"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${matConfig.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${matConfig.dotClass}`} />
                      <span>{matConfig.label}</span>
                    </button>
                  </div>

                  <span className="hidden sm:inline text-white/10">|</span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase text-gray-400">Pendências:</span>
                    {pendingItems.length > 0 ? (
                      pendingItems.map((item, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        >
                          <Wrench className="w-2.5 h-2.5" />
                          <span>{item}</span>
                        </span>
                      ))
                    ) : !pendingNotes ? (
                      <span className="text-[11px] text-emerald-400/90 font-medium">Nenhuma</span>
                    ) : null}
                    {pendingNotes && (
                      <span className="text-[11px] text-amber-300 italic">"{pendingNotes}"</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openPendenciesModal(sale)}
                  className="text-[11px] font-bold text-gold-400 hover:text-gold-300 bg-gold-500/10 hover:bg-gold-500/20 border border-gold-500/25 px-3 py-1 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
                >
                  Editar Material / Pendências
                </button>
              </div>

              {/* 5. Centro de Custos da Obra (Orçado vs Realizado) */}
              {(() => {
                const expenses = sale.expenses || [];
                const actualCost = expenses.reduce((sum, e) => sum + e.amount, 0);
                const budgetedCost = sale.financials.productionCost;
                const budgetVariance = budgetedCost - actualCost;
                const isOverBudget = actualCost > budgetedCost;
                const realProfit = sale.financials.totalAmount - actualCost;
                const realMargin = sale.financials.totalAmount > 0 ? (realProfit / sale.financials.totalAmount) * 100 : 0;

                return (
                  <div className="pt-3 border-t border-white/10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-dark-900/80 p-3.5 rounded-xl border border-gold-500/15">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs">
                      <div className="flex items-center gap-1.5 text-gold-400 font-bold uppercase tracking-wider text-[11px]">
                        <Coins className="w-4 h-4 text-gold-400" />
                        <span>Centro de Custos da Obra:</span>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-gray-400">
                          Orçado: <strong className="text-white font-mono">{formatCurrency(budgetedCost)}</strong>
                        </span>
                        <span className="text-gray-400">
                          Gastos Reais: <strong className="text-amber-400 font-mono">{formatCurrency(actualCost)}</strong>
                          <span className="text-[10px] text-gray-400 ml-1">({expenses.length} lançamentos)</span>
                        </span>
                        <span className="text-gray-400">
                          Lucro Real: <strong className={`font-mono font-bold ${realProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {formatCurrency(realProfit)} ({realMargin.toFixed(1)}%)
                          </strong>
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isOverBudget 
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}>
                          {isOverBudget 
                            ? `Estourou (-${formatCurrency(Math.abs(budgetVariance))})` 
                            : `Dentro do orçamento (+${formatCurrency(budgetVariance)})`
                          }
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedSaleForCostsId(sale.id)}
                      className="flex items-center justify-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-black transition-all whitespace-nowrap shadow-sm shrink-0"
                    >
                      <Receipt className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Custos da Obra ({expenses.length})</span>
                    </button>
                  </div>
                );
              })()}

              {/* Galeria de Fotos da Obra */}
              {(sale.photos || []).length > 0 && (
                <div className="pt-3 border-t border-white/5 space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-gold-400" />
                    <span className="text-xs font-bold text-gold-400 uppercase tracking-wider">
                      Galeria de Fotos — {(sale.photos || []).length} foto{(sale.photos || []).length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {(sale.photos || []).map(photo => (
                      <div key={photo.id} className="relative group">
                        <img
                          src={photo.url}
                          alt={photo.caption || 'Foto da obra'}
                          className="w-full h-24 object-cover rounded-xl border border-white/10 cursor-pointer hover:border-gold-500/50 transition-all"
                          onClick={() => setAdminLightbox(photo)}
                        />
                        <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-[9px] text-white p-1 rounded-b-xl truncate opacity-0 group-hover:opacity-100 transition-opacity">
                          {photo.uploadedBy}
                        </div>
                        <button
                          onClick={() => {
                            if (window.confirm('Excluir esta foto da obra?')) {
                              deleteProjectPhoto(sale.id, photo.id, photo.storagePath);
                            }
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-500"
                          title="Excluir foto"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                        {photo.caption && (
                          <div className="text-[9px] text-gray-400 mt-1 truncate px-0.5" title={photo.caption}>
                            {photo.caption}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        </div>
      )}

      {/* Paginação Profissional no Rodapé */}
      {filteredSales.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-dark-850 px-4 py-3 rounded-2xl border border-white/5 text-xs">
          <div className="flex items-center gap-3 text-gray-400">
            <span>
              Mostrando{' '}
              <strong className="text-white font-mono">
                {startIndex + 1}–{Math.min(startIndex + pageSize, filteredSales.length)}
              </strong>{' '}
              de <strong className="text-white font-mono">{filteredSales.length}</strong>{' '}
              {filteredSales.length === 1 ? 'pedido' : 'pedidos'}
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
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-dark-900 border border-white/10 text-gray-300 hover:text-white hover:border-gold-500/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Página anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Anterior</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
              .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
                if (idx > 0 && p - arr[idx - 1] > 1) acc.push('ellipsis');
                acc.push(p);
                return acc;
              }, [])
              .map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-1.5 text-gray-500">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCurrentPage(item)}
                    className={`min-w-[30px] h-[30px] px-2 rounded-lg font-mono font-bold transition-all cursor-pointer ${
                      item === safePage
                        ? 'bg-gold-500 text-black shadow-sm'
                        : 'bg-dark-900 text-gray-400 hover:text-white border border-white/10'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-dark-900 border border-white/10 text-gray-300 hover:text-white hover:border-gold-500/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Próxima página"
            >
              <span className="hidden sm:inline">Próxima</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Modal: Controle de Material & Pendências da Obra */}
      <Modal
        isOpen={Boolean(pendenciesSale)}
        onClose={() => setPendenciesSaleId(null)}
        title={pendenciesSale ? `Material & Pendências — ${pendenciesSale.orderNumber}` : 'Material & Pendências'}
        subtitle={pendenciesSale ? `${pendenciesSale.client.name} • ${pendenciesSale.containerName}` : undefined}
        maxWidth="lg"
      >
        {pendenciesSale && (
          <form onSubmit={handleSavePendencies} className="space-y-5 text-xs">
            {/* 1. Status do Material (3 etapas) */}
            <div>
              <label className="text-gray-300 font-bold uppercase tracking-wider text-[11px] block mb-2">
                1. Status do Material
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['nao_pedido', 'pedido', 'recebido'] as MaterialStatus[]).map(st => {
                  const cfg = MATERIAL_STATUS_CONFIG[st];
                  const active = editMaterialStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditMaterialStatus(st)}
                      className={`p-3 rounded-xl border text-center font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                        active
                          ? cfg.badgeClass + ' ring-1 ring-current'
                          : 'bg-dark-950 border-white/10 text-gray-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${active ? cfg.dotClass : 'bg-gray-600'}`} />
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Itens que faltam no serviço */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-gray-300 font-bold uppercase tracking-wider text-[11px]">
                  2. O que está faltando nesta obra?
                </label>
                {editPendingItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditPendingItems([])}
                    className="text-[11px] text-gray-400 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    Desmarcar todos
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {PRESET_PENDING_ITEMS.map(item => {
                  const selected = editPendingItems.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleEditPendingItem(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        selected
                          ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                          : 'bg-dark-950 text-gray-400 border-white/10 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-rose-400" />}
                      <span>{item}</span>
                    </button>
                  );
                })}

                {/* Itens personalizados já adicionados */}
                {editPendingItems
                  .filter(item => !PRESET_PENDING_ITEMS.includes(item))
                  .map(customItem => (
                    <button
                      key={customItem}
                      type="button"
                      onClick={() => toggleEditPendingItem(customItem)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border bg-rose-500/20 text-rose-200 border-rose-500/50 transition-all cursor-pointer flex items-center gap-1.5"
                      title="Clique para remover"
                    >
                      <Check className="w-3.5 h-3.5 text-rose-400" />
                      <span>{customItem}</span>
                      <X className="w-3 h-3 ml-0.5 text-rose-300" />
                    </button>
                  ))}
              </div>

              {/* Adicionar outro item personalizado */}
              <div className="flex items-center gap-2 mt-3">
                <input
                  type="text"
                  placeholder="Adicionar outro item que falta (ex: Pingadeira, Vidro lateral)..."
                  value={customPendingInput}
                  onChange={e => setCustomPendingInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomPendingItem();
                    }
                  }}
                  className="flex-1 bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPendingItem}
                  className="px-3 py-2 rounded-xl bg-dark-800 hover:bg-dark-750 text-gold-400 border border-gold-500/30 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  + Adicionar
                </button>
              </div>
            </div>

            {/* 3. Observação livre */}
            <div>
              <label className="text-gray-300 font-bold uppercase tracking-wider text-[11px] block mb-1.5">
                3. Observação livre (opcional)
              </label>
              <textarea
                rows={2}
                placeholder="Ex: Aguardando entrega da calha na quinta-feira; falta confirmar cor do rufo com o cliente..."
                value={editPendingNotes}
                onChange={e => setEditPendingNotes(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => setPendenciesSaleId(null)}
                className="px-4 py-2 rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 bg-gold-500 hover:bg-gold-600 text-black font-bold px-5 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Nova / Editar Venda */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSaleId ? 'Editar Pedido de Venda' : 'Cadastrar Novo Pedido de Venda'}
        subtitle="Vincule as especificações do cliente, endereço de montagem e equipe operacional"
        maxWidth="3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Cliente */}
          <div>
            <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider mb-2">
              1. Dados do Cliente
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-300 block mb-1">Nome / Razão Social *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: João da Silva / Imobiliária Alpha"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">CPF ou CNPJ *</label>
                <input
                  type="text"
                  required
                  placeholder="000.000.000-00 ou 00.000.000/0001-00"
                  value={clientDoc}
                  onChange={e => setClientDoc(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Telefone / WhatsApp *</label>
                <input
                  type="text"
                  required
                  placeholder="(11) 99999-9999"
                  value={clientPhone}
                  onChange={e => setClientPhone(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">E-mail *</label>
                <input
                  type="email"
                  required
                  placeholder="cliente@email.com"
                  value={clientEmail}
                  onChange={e => setClientEmail(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          {/* Endereço de Montagem */}
          <div className="pt-3 border-t border-white/5">
            <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider mb-2">
              2. Endereço Completo de Instalação / Montagem
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-300 block mb-1">Rua / Avenida *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Av. Paulista"
                  value={street}
                  onChange={e => setStreet(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Número *</label>
                <input
                  type="text"
                  required
                  placeholder="1000"
                  value={number}
                  onChange={e => setNumber(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Bairro *</label>
                <input
                  type="text"
                  required
                  placeholder="Bela Vista"
                  value={neighborhood}
                  onChange={e => setNeighborhood(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Cidade *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Foz do Iguaçu"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Estado (UF) *</label>
                <select
                  value={state}
                  onChange={e => setState(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500 cursor-pointer"
                >
                  {BRAZIL_STATES.map(uf => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">CEP *</label>
                <input
                  type="text"
                  required
                  placeholder="85850-000"
                  value={zipCode}
                  onChange={e => setZipCode(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-gray-300 block mb-1">Ponto de Referência / Condições de Acesso Munck</label>
                <input
                  type="text"
                  placeholder="Ex: Portão de carga lateral, fiação aérea alta liberada para guindaste"
                  value={landmark}
                  onChange={e => setLandmark(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          {/* Contêiner e Customizações */}
          <div className="pt-3 border-t border-white/5">
            <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider mb-2">
              3. Modelo do Produto (Modular / Cobertura / Estrutura) & Opcionais
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-300 block mb-1">Selecione o Modelo *</label>
                <select
                  value={selectedContainerId}
                  onChange={e => handleContainerChange(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500 cursor-pointer"
                >
                  {containers.map(c => {
                    const typeTag = c.productType === 'cobertura_metalica' 
                      ? '[Cobertura Metálica]' 
                      : c.productType === 'estrutura_metalica' 
                      ? '[Estrutura Metálica]' 
                      : '[Modular]';
                    return (
                      <option key={c.id} value={c.id}>
                        {typeTag} {c.name} ({c.dimensions.length}m × {c.dimensions.width}m - {c.areaM2}m²)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Personalizações Extras (separadas por vírgula)</label>
                <input
                  type="text"
                  placeholder="Ex: Ar condicionado 12k BTUs, Vidro blindex fumê, Deck superior"
                  value={customNotes}
                  onChange={e => setCustomNotes(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          {/* Financeiro */}
          <div className="pt-3 border-t border-white/5">
            <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider mb-2">
              4. Condições Financeiras & Orçamento Inicial
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-xs text-gold-400 font-semibold block mb-1">Valor da Venda (R$) *</label>
                <input
                  type="number"
                  required
                  value={totalAmount}
                  onChange={e => setTotalAmount(Number(e.target.value))}
                  className="w-full bg-dark-950 border border-gold-500/40 rounded-xl px-3 py-2 text-sm text-gold-300 font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-amber-400 font-semibold block mb-1">Custo Orçado / Teto (R$) *</label>
                <input
                  type="number"
                  required
                  value={productionCost}
                  onChange={e => setProductionCost(Number(e.target.value))}
                  className="w-full bg-dark-950 border border-amber-500/40 rounded-xl px-3 py-2 text-sm text-amber-300 font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-emerald-400 font-semibold block mb-1">Valor de Entrada (R$) *</label>
                <input
                  type="number"
                  required
                  value={downPayment}
                  onChange={e => setDownPayment(Number(e.target.value))}
                  className="w-full bg-dark-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-sm text-emerald-300 font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Forma de Pagamento *</label>
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          {/* Agenda & Equipe de Montagem */}
          <div className="pt-3 border-t border-white/5">
            <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider mb-2">
              5. Agenda e Equipe de Montagem Escalada
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              <div>
                <label className="text-xs text-gray-300 block mb-1">Data de Início da Montagem *</label>
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={e => setScheduledDate(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-amber-400 font-semibold block mb-1">Duração Estimada (Dias) *</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  required
                  value={estimatedDurationDays}
                  onChange={e => setEstimatedDurationDays(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-dark-950 border border-amber-500/40 rounded-xl px-3 py-2 text-sm text-amber-300 font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-300 block mb-1">Horário Previsto *</label>
                <input
                  type="time"
                  required
                  value={scheduledTime}
                  onChange={e => setScheduledTime(e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-2">
                Selecione os Colaboradores Designados para a Instalação:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {collaborators.map(c => {
                  const isSelected = selectedCollabIds.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      onClick={() => toggleCollaboratorSelection(c.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between text-xs ${
                        isSelected 
                          ? 'bg-gold-500/15 border-gold-500/50 text-white' 
                          : 'bg-dark-950 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      <div>
                        <span className="font-semibold block">{c.name}</span>
                        <span className="text-[10px] text-gold-400/80">{c.role}</span>
                      </div>
                      <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                        isSelected ? 'bg-gold-500 border-gold-500 text-black' : 'border-gray-600'
                      }`}>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-400 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 bg-gold-500 hover:bg-gold-600 text-black font-bold px-6 py-2.5 rounded-xl text-sm transition-all"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[3]" />
              <span>{editingSaleId ? 'Atualizar Pedido' : 'Concluir Cadastro de Venda'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Ordem de Serviço (OS) Pronta para Impressão */}
      <Modal
        isOpen={!!selectedSaleForOS}
        onClose={() => setSelectedSaleForOS(null)}
        title="Ordem de Serviço (OS) Técnica"
        subtitle="Documento técnico oficial para logística e montagem em campo"
        maxWidth="3xl"
      >
        {selectedSaleForOS && (
          <div className="space-y-6 text-xs text-gray-200">
            {/* Printable Document Box */}
            <div id="printable-os" className="bg-dark-950 p-4 sm:p-6 rounded-2xl border border-gold-500/30 space-y-5">
              {/* OS Header with Logo */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-gold-500/20 pb-4 text-center sm:text-left">
                <img
                  src="/modbox_logo_dourado.png"
                  alt="ModBox"
                  className="h-14 object-contain"
                />
                <div className="text-right">
                  <div className="font-mono text-base font-extrabold text-gold-400">
                    ORDEM DE SERVIÇO: {selectedSaleForOS.orderNumber}
                  </div>
                  <div className="text-gray-400 text-[11px]">
                    Emissão: {new Date().toLocaleDateString('pt-BR')} | ModBox Engenharia
                  </div>
                </div>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-gold-400 block mb-1">Dados do Cliente</span>
                  <div className="font-bold text-white text-sm">{selectedSaleForOS.client.name}</div>
                  <div className="text-gray-400">CPF/CNPJ: {selectedSaleForOS.client.document}</div>
                  <div className="text-gray-400">Telefone: {selectedSaleForOS.client.phone}</div>
                </div>

                <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-gold-400 block mb-1">Local da Montagem</span>
                  <div className="font-bold text-white text-sm">
                    {selectedSaleForOS.installationAddress.street}, {selectedSaleForOS.installationAddress.number}
                  </div>
                  <div className="text-gray-400">
                    {selectedSaleForOS.installationAddress.neighborhood} - {selectedSaleForOS.installationAddress.city}/{selectedSaleForOS.installationAddress.state}
                  </div>
                  {selectedSaleForOS.installationAddress.landmark && (
                    <div className="text-gold-300 text-[11px] mt-1">Ref: {selectedSaleForOS.installationAddress.landmark}</div>
                  )}
                </div>
              </div>

              {/* Contêiner Details */}
              <div className="bg-dark-900 p-3 rounded-xl border border-white/5">
                <span className="text-[10px] uppercase font-bold text-gold-400 block mb-1">Produto & Especificações</span>
                <div className="font-bold text-white text-sm">{selectedSaleForOS.containerName}</div>
                {selectedSaleForOS.customizations.length > 0 && (
                  <div className="text-gray-300 mt-1">
                    Opcionais: {selectedSaleForOS.customizations.join(' • ')}
                  </div>
                )}
              </div>

              {/* Checklist & Signatures */}
              <div className="border-t border-white/5 pt-4">
                <span className="text-[10px] uppercase font-bold text-gold-400 block mb-2">Conferência de Entrega</span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>[ ] Estrutura instalada e alinhada</div>
                  <div>[ ] Fixação e vedação conferidas</div>
                  <div>[ ] Acabamento e limpeza do local</div>
                  <div>[ ] Serviço conferido e aprovado pelo cliente</div>
                </div>
              </div>

              {/* Signature lines */}
              <div className="grid grid-cols-2 gap-8 pt-8 text-center text-[11px] text-gray-400">
                <div className="border-t border-gray-600 pt-2">
                  Responsável pela Montagem — ModBox
                </div>
                <div className="border-t border-gray-600 pt-2">
                  Cliente — {selectedSaleForOS.client.name}
                </div>
              </div>
            </div>

            {/* Print Action */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handlePrintOS(selectedSaleForOS)}
                className="flex items-center gap-2 bg-gold-500 hover:bg-gold-600 text-black font-bold px-6 py-2.5 rounded-xl text-sm transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4 stroke-[3]" />
                <span>Imprimir / Gerar PDF</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Centro de Custos por Obra (Orçado vs Realizado) */}
      <Modal
        isOpen={!!selectedSaleForCosts}
        onClose={() => setSelectedSaleForCostsId(null)}
        title={selectedSaleForCosts ? `Centro de Custos da Obra — ${selectedSaleForCosts.client.name}` : ''}
        subtitle={selectedSaleForCosts ? `Lançamento de custos reais, controle de materiais e margem de lucro (${selectedSaleForCosts.orderNumber})` : ''}
        maxWidth="4xl"
      >
        {selectedSaleForCosts && (() => {
          const expenses = selectedSaleForCosts.expenses || [];
          const actualCosts = expenses.reduce((sum, exp) => sum + exp.amount, 0);
          const budgetedCost = selectedSaleForCosts.financials.productionCost;
          const totalAmount = selectedSaleForCosts.financials.totalAmount;
          const realProfit = totalAmount - actualCosts;
          const realMargin = totalAmount > 0 ? (realProfit / totalAmount) * 100 : 0;
          const budgetedProfit = totalAmount - budgetedCost;
          const budgetedMargin = totalAmount > 0 ? (budgetedProfit / totalAmount) * 100 : 0;
          const variance = budgetedCost - actualCosts;
          const isOverBudget = actualCosts > budgetedCost;

          return (
            <div className="space-y-6">
              {/* Resumo Financeiro da Obra em Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">
                    Valor da Venda (Contrato)
                  </span>
                  <div className="text-lg font-extrabold text-gold-400 font-mono mt-0.5">
                    {formatCurrency(totalAmount)}
                  </div>
                  <span className="text-[10px] text-gray-400">Receita total da obra</span>
                </div>

                <div className="bg-dark-900 p-3.5 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">
                    Custo Orçado Inicial
                  </span>
                  <div className="text-lg font-extrabold text-white font-mono mt-0.5">
                    {formatCurrency(budgetedCost)}
                  </div>
                  <span className="text-[10px] text-gray-400">Margem orçada: {budgetedMargin.toFixed(1)}%</span>
                </div>

                <div className={`bg-dark-900 p-3.5 rounded-xl border ${isOverBudget ? 'border-rose-500/40' : 'border-amber-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-amber-400 block">
                      Gastos Reais Lançados
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300">
                      {expenses.length} itens
                    </span>
                  </div>
                  <div className="text-lg font-extrabold text-amber-400 font-mono mt-0.5">
                    {formatCurrency(actualCosts)}
                  </div>
                  <span className={`text-[10px] font-semibold ${isOverBudget ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {isOverBudget 
                      ? `Estourou teto em ${formatCurrency(Math.abs(variance))}`
                      : `Sobra orçada: ${formatCurrency(variance)}`
                    }
                  </span>
                </div>

                <div className="bg-dark-900 p-3.5 rounded-xl border border-emerald-500/30">
                  <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                    Lucro Realizado da Obra
                  </span>
                  <div className={`text-lg font-extrabold font-mono mt-0.5 ${realProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatCurrency(realProfit)}
                  </div>
                  <span className="text-[10px] text-emerald-400/90 font-semibold">
                    Margem real: {realMargin.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Seção Inteligente: Apropriação de Diárias da Equipe Escalada (1 Clique) */}
              {(() => {
                const assignedCols = collaborators.filter(c => selectedSaleForCosts.assignedCollaboratorIds?.includes(c.id));
                const pendingCollabsList = assignedCols
                  .filter(col => col.paymentModel !== 'mensal' && !expenses.some(e => e.collaboratorId === col.id || (e.category === 'mao_de_obra_montagem' && e.description.toLowerCase().includes(col.name.toLowerCase()))))
                  .map(col => {
                    const days = collabDaysOverride[col.id] !== undefined ? collabDaysOverride[col.id] : (selectedSaleForCosts.schedule?.estimatedDurationDays || 1);
                    const amount = (col.dailyRate || 280) * days;
                    return { collab: col, days, amount };
                  });
                const totalPendingAmount = pendingCollabsList.reduce((sum, item) => sum + item.amount, 0);

                return (
                  <div className="bg-gradient-to-br from-dark-900 to-dark-850 p-4 rounded-2xl border border-emerald-500/30 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                            Equipe Escalada & Diárias / Valores Extras
                            <span className="text-[10px] normal-case font-normal px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                              {assignedCols.length} profissional(is)
                            </span>
                          </h4>
                          <p className="text-[11px] text-gray-400">
                            Lance as diárias dos diaristas ou valores extras/viagens dos mensalistas com 1 clique.
                          </p>
                        </div>
                      </div>

                      {pendingCollabsList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleLaunchAllCollabsDailyRates(selectedSaleForCosts.id, pendingCollabsList)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-xs flex items-center gap-1.5 transition-all self-start sm:self-auto shadow-lg shadow-emerald-500/10 cursor-pointer"
                        >
                          <DollarSign className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Lançar {pendingCollabsList.length} Diaristas ({formatCurrency(totalPendingAmount)})</span>
                        </button>
                      )}
                    </div>

                    {assignedCols.length === 0 ? (
                      <div className="bg-dark-950/60 p-3 rounded-xl border border-white/5 text-xs text-gray-400 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          Nenhum colaborador vinculado a esta obra ainda. Edite o pedido para escalar montadores e calcular as diárias.
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                        {assignedCols.map(col => {
                          const isMensal = col.paymentModel === 'mensal';
                          const defaultDays = selectedSaleForCosts.schedule?.estimatedDurationDays || 1;
                          const currentDays = collabDaysOverride[col.id] !== undefined ? collabDaysOverride[col.id] : defaultDays;
                          const rate = isMensal ? (col.extraRate || col.dailyRate || 150) : (col.dailyRate || 280);
                          const totalAmount = rate * currentDays;
                          const launchedExpense = expenses.find(e => 
                            e.collaboratorId === col.id || 
                            (e.category === 'mao_de_obra_montagem' && e.description.toLowerCase().includes(col.name.toLowerCase()))
                          );
                          const isLaunched = !!launchedExpense;

                          return (
                            <div
                              key={col.id}
                              className={`p-3 rounded-xl border transition-all flex flex-col justify-between space-y-2.5 ${
                                isLaunched 
                                  ? 'bg-dark-950/80 border-emerald-500/20' 
                                  : 'bg-dark-950 border-white/10 hover:border-emerald-500/40'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-lg bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-400 font-bold text-xs">
                                    {col.name.charAt(0)}
                                  </div>
                                  <div>
                                    <div className="text-xs font-bold text-white leading-tight flex items-center gap-1.5">
                                      <span>{col.name}</span>
                                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                                        isMensal
                                          ? 'bg-gold-500/20 text-gold-400 border border-gold-500/30'
                                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                      }`}>
                                        {isMensal ? 'Mensalista' : 'Diarista'}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-gray-400">{col.role}</div>
                                  </div>
                                </div>

                                <div className="text-right">
                                  <span className={`text-[11px] font-mono font-bold ${isMensal ? 'text-amber-400' : 'text-emerald-400'}`}>
                                    {formatCurrency(rate)}
                                  </span>
                                  <span className="text-[10px] text-gray-500 block">
                                    {isMensal ? 'extra / dia' : '/ dia'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                                {!isLaunched ? (
                                  <>
                                    <div className="flex items-center gap-1.5 text-xs text-gray-300">
                                      <label className="text-[10px] text-gray-400">
                                        {isMensal ? 'Dias Extras:' : 'Dias:'}
                                      </label>
                                      <input
                                        type="number"
                                        min="0.5"
                                        max="60"
                                        step="0.5"
                                        value={currentDays}
                                        onChange={e => setCollabDaysOverride(prev => ({
                                          ...prev,
                                          [col.id]: Math.max(0.5, parseFloat(e.target.value) || 1)
                                        }))}
                                        className="w-14 bg-dark-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-center text-white font-mono focus:outline-none focus:border-emerald-500"
                                      />
                                      <span className="text-[11px] text-gray-400 font-mono">
                                        = <strong className={`${isMensal ? 'text-amber-400' : 'text-emerald-400'} font-bold`}>{formatCurrency(totalAmount)}</strong>
                                      </span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handleLaunchCollabDailyRate(selectedSaleForCosts.id, col, currentDays)}
                                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all flex items-center gap-1 border cursor-pointer ${
                                        isMensal
                                          ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border-amber-500/30'
                                          : 'bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border-emerald-500/30'
                                      }`}
                                    >
                                      <Plus className="w-3 h-3 stroke-[3]" />
                                      <span>{isMensal ? 'Lançar Extra' : 'Lançar no Caixa'}</span>
                                    </button>
                                  </>
                                ) : (
                                  <div className="w-full flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Lançado na obra ({formatCurrency(launchedExpense.amount)})</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => deleteProjectExpense(selectedSaleForCosts.id, launchedExpense.id)}
                                      className="text-[10px] text-gray-500 hover:text-rose-400 transition-colors underline cursor-pointer"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Formulário: Lançar Custo / Material Nesta Obra */}
              <div className="bg-dark-900/90 p-4 rounded-2xl border border-gold-500/20 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gold-500"></div>
                  <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider">
                    Lançar Custo / Material Desta Obra
                  </h4>
                </div>
                <form onSubmit={handleAddExpense} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] text-gray-300 block mb-1">
                        Descrição do Material ou Despesa *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: 10 parafusos autobrocantes, R$50 ferro..."
                        value={expenseDesc}
                        onChange={e => setExpenseDesc(e.target.value)}
                        className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-gray-300 block mb-1">
                        Valor Gasto (R$) *
                      </label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        min="0.01"
                        placeholder="0,00"
                        value={expenseAmount}
                        onChange={e => setExpenseAmount(e.target.value)}
                        className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-gold-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-gray-300 block mb-1">
                        Categoria do Custo *
                      </label>
                      <select
                        value={expenseCategory}
                        onChange={e => setExpenseCategory(e.target.value as CashFlowCategory)}
                        className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                      >
                        <option value="materia_prima">Matéria-Prima / Aço Corten</option>
                        <option value="serralheria">Serralheria & Ferragens</option>
                        <option value="eletrica_hidraulica">Elétrica & Hidráulica</option>
                        <option value="mao_de_obra_montagem">Mão de Obra / Diária Extra</option>
                        <option value="transporte_munck">Transporte / Munck</option>
                        <option value="administrativo">Administrativo / Licenças</option>
                        <option value="outros">Outros Suprimentos</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] text-gray-300 block mb-1">Data da Despesa</label>
                      <input
                        type="date"
                        required
                        value={expenseDate}
                        onChange={e => setExpenseDate(e.target.value)}
                        className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[11px] text-gray-300 block mb-1">
                        Fornecedor / Loja / Observação (Opcional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Ex: Casa do Parafuso, Serralheria Central, NF-e 4521..."
                          value={expenseNotes}
                          onChange={e => setExpenseNotes(e.target.value)}
                          className="flex-1 bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold-500"
                        />
                        <button
                          type="submit"
                          className="flex items-center gap-1.5 bg-gold-500 hover:bg-gold-600 text-black font-bold px-4 py-2 rounded-xl text-xs transition-all whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Lançar Custo na Obra</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              {/* Histórico dos Custos Lançados na Obra */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Histórico de Gastos desta Obra ({expenses.length})
                  </h4>
                  <span className="text-xs text-gray-400">
                    Total Realizado: <strong className="text-gold-400 font-mono">{formatCurrency(actualCosts)}</strong>
                  </span>
                </div>

                {expenses.length === 0 ? (
                  <div className="text-center py-8 bg-dark-900 rounded-xl border border-white/5 text-gray-500 text-xs">
                    Nenhum custo lançado para esta obra ainda. Use o formulário acima para cadastrar os materiais e despesas compradas para esta obra.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-white/5">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-dark-950 text-gray-400 text-[10px] uppercase font-bold border-b border-white/5">
                        <tr>
                          <th className="py-2.5 px-3">Data</th>
                          <th className="py-2.5 px-3">Descrição do Material/Gasto</th>
                          <th className="py-2.5 px-3">Categoria</th>
                          <th className="py-2.5 px-3">Fornecedor / Observação</th>
                          <th className="py-2.5 px-3 text-right">Valor Gasto</th>
                          <th className="py-2.5 px-3 text-center">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 bg-dark-900">
                        {expenses.map(exp => (
                          <tr key={exp.id} className="hover:bg-dark-850/50 transition-colors">
                            <td className="py-2 px-3 text-gray-400 whitespace-nowrap font-mono text-[11px]">
                              {new Date(exp.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                            </td>
                            <td className="py-2 px-3 font-semibold text-white">
                              {exp.description}
                            </td>
                            <td className="py-2 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-dark-750 text-gold-300 border border-gold-500/20">
                                {EXPENSE_CATEGORY_LABELS[exp.category] || exp.category}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-gray-400 text-[11px]">
                              {exp.notes || '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-400 whitespace-nowrap">
                              {formatCurrency(exp.amount)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <button
                                onClick={() => {
                                  if (window.confirm(`Excluir o gasto "${exp.description}" de ${formatCurrency(exp.amount)}?`)) {
                                    deleteProjectExpense(selectedSaleForCosts.id, exp.id);
                                  }
                                }}
                                title="Excluir custo da obra"
                                className="p-1 text-gray-400 hover:text-rose-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-dark-950 border-t border-white/10 font-bold">
                        <tr>
                          <td colSpan={4} className="py-2.5 px-3 text-right text-gray-300 text-xs">
                            Soma dos Custos Desta Obra:
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-amber-400 text-sm">
                            {formatCurrency(actualCosts)}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>

              {/* Informação sobre Integração Automática */}
              <div className="p-3 bg-dark-950 rounded-xl border border-gold-500/20 text-[11px] text-gray-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  💡 <strong>Abatimento Automático:</strong> Os custos lançados aqui são abatidos imediatamente do lucro desta obra e integrados em tempo real ao <strong>Financeiro geral</strong>.
                </span>
                <button
                  onClick={() => setSelectedSaleForCostsId(null)}
                  className="px-4 py-1.5 rounded-lg bg-dark-800 hover:bg-dark-750 text-white font-semibold text-xs border border-white/10 transition-all self-end sm:self-auto shrink-0"
                >
                  Concluir
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Admin Photo Lightbox */}
      {adminLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4"
          onClick={() => setAdminLightbox(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <img
              src={adminLightbox.url}
              alt={adminLightbox.caption || 'Foto da obra'}
              className="w-full rounded-2xl max-h-[78vh] object-contain shadow-2xl"
            />
            <div className="mt-3 space-y-1 px-1">
              {adminLightbox.caption && (
                <p className="text-sm text-white font-medium">{adminLightbox.caption}</p>
              )}
              <p className="text-xs text-gray-400">
                Enviado por{' '}
                <span className="text-gold-400 font-semibold">{adminLightbox.uploadedBy}</span>{' '}
                em {new Date(adminLightbox.uploadedAt).toLocaleDateString('pt-BR', {
                  day: '2-digit', month: 'long', year: 'numeric'
                })}
              </p>
            </div>
            <button
              onClick={() => setAdminLightbox(null)}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

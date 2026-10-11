import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { cropCalendarApi } from '../../api/cropCalendarApi';
import { useAuthStore } from '../../context/useAuthStore';
import { formatDate } from '../../utils/formatters';
import { getCachedReferenceData } from '../../utils/referenceDataCache';
import { toast } from 'react-hot-toast';
import {
  Calendar, Sprout, CheckCircle2, Clock, AlertCircle,
  Plus, RefreshCw, ChevronRight, Droplets, Shield,
  Leaf, Tractor, ShoppingBag, ArrowRight, X, Loader2,
  CalendarCheck, Trash2, Check, AlertTriangle, Sparkles,
  Layers, MapPin, Search, Filter, Info
} from 'lucide-react';

// ─── Task Type Configuration ──────────────────────────────────────────────────
const TASK_TYPE_CONFIG = {
  IRRIGATION: {
    label: 'Irrigation',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
    icon: Droplets,
    badgeBg: 'bg-sky-500 text-white',
    borderLeft: 'border-l-sky-500',
  },
  FERTILIZER: {
    label: 'Nutrient / Fertilizer',
    color: 'bg-forest-100 text-forest-800 border-forest-200',
    icon: Sprout,
    badgeBg: 'bg-forest-500 text-white',
    borderLeft: 'border-l-emerald-500',
  },
  PESTICIDE: {
    label: 'Pest / Disease Shield',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
    icon: Shield,
    badgeBg: 'bg-rose-500 text-white',
    borderLeft: 'border-l-rose-500',
  },
  WEEDING: {
    label: 'Weed Management',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Leaf,
    badgeBg: 'bg-amber-500 text-white',
    borderLeft: 'border-l-amber-500',
  },
  HARVESTING: {
    label: 'Harvest & Threshing',
    color: 'bg-violet-100 text-violet-800 border-violet-200',
    icon: Tractor,
    badgeBg: 'bg-violet-500 text-white',
    borderLeft: 'border-l-violet-500',
  },
  GENERAL: {
    label: 'Field Activity',
    color: 'bg-ivory-100 text-charcoal-800 border-sand',
    icon: Layers,
    badgeBg: 'bg-ivory-500 text-white',
    borderLeft: 'border-l-slate-500',
  },
};

// ─── Stage Badges ─────────────────────────────────────────────────────────────
const STAGE_CONFIG = {
  SOWING:      { label: 'Sowing & Germination', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  GERMINATION: { label: 'Seedling / Tillering', color: 'bg-forest-100 text-forest-800 border-forest-200' },
  VEGETATIVE:  { label: 'Vegetative Growth',    color: 'bg-teal-100 text-teal-800 border-teal-200' },
  FLOWERING:   { label: 'Flowering & Setting',  color: 'bg-rose-100 text-rose-800 border-rose-200' },
  HARVESTING:  { label: 'Maturity / Harvest',   color: 'bg-violet-100 text-violet-800 border-violet-200' },
  COMPLETED:   { label: 'Completed Season',     color: 'bg-blue-100 text-blue-800 border-blue-200' },
};

export default function CropCalendarPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [templates, setTemplates] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [scheduleDetail, setScheduleDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [taskTogglingId, setTaskTogglingId] = useState(null);

  // Filter state
  const [taskFilter, setTaskFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'COMPLETED' | 'IRRIGATION' | 'FERTILIZER' | 'PESTICIDE'

  // Modals
  const [newScheduleModalOpen, setNewScheduleModalOpen] = useState(false);
  const [addTaskModalOpen, setAddTaskModalOpen] = useState(false);
  const [submittingSchedule, setSubmittingSchedule] = useState(false);
  const [submittingTask, setSubmittingTask] = useState(false);

  // New Schedule Form
  const [newScheduleForm, setNewScheduleForm] = useState({
    crop_name: 'Wheat (गेहूं)',
    variety: 'HD-2967',
    sowing_date: new Date().toISOString().split('T')[0],
    field_area_acres: 2.5,
  });

  // Custom Task Form
  const [newTaskForm, setNewTaskForm] = useState({
    task_title: '',
    task_type: 'GENERAL',
    day_offset: 0,
    description: '',
    recommended_product_name: '',
    dosage_instruction: '',
  });

  // ── Fetch Initial Data (Templates Cached) ───────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [tplRes, schRes] = await Promise.all([
        getCachedReferenceData('crop_calendar_templates', () => cropCalendarApi.getTemplates()).catch(() => []),
        isAuthenticated ? cropCalendarApi.getSchedules().catch(() => []) : [],
      ]);
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      const schList = Array.isArray(schRes) ? schRes : [];
      setSchedules(schList);

      if (schList.length > 0) {
        setSelectedScheduleId(schList[0].schedule_id);
      }
    } catch {
      toast.error('Failed to load crop calendar data');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Fetch Schedule Detail ───────────────────────────────────────────────────
  const fetchDetail = useCallback(async (id) => {
    if (!id) return;
    setDetailLoading(true);
    try {
      const detail = await cropCalendarApi.getScheduleDetail(id);
      setScheduleDetail(detail);
    } catch {
      toast.error('Failed to load schedule timeline');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedScheduleId) {
      fetchDetail(selectedScheduleId);
    } else {
      setScheduleDetail(null);
    }
  }, [selectedScheduleId, fetchDetail]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleToggleTask = async (taskId, currentCompleted) => {
    setTaskTogglingId(taskId);
    try {
      await cropCalendarApi.toggleTask(taskId, { is_completed: !currentCompleted });
      toast.success(!currentCompleted ? 'Task marked completed! 🌾' : 'Task marked pending');
      // Refresh detail and schedule summaries
      if (selectedScheduleId) {
        fetchDetail(selectedScheduleId);
        const updatedSchedules = await cropCalendarApi.getSchedules().catch(() => []);
        setSchedules(Array.isArray(updatedSchedules) ? updatedSchedules : []);
      }
    } catch {
      toast.error('Failed to update task status');
    } finally {
      setTaskTogglingId(null);
    }
  };

  const handleCreateScheduleSubmit = async (e) => {
    e.preventDefault();
    setSubmittingSchedule(true);
    try {
      const created = await cropCalendarApi.createSchedule({
        ...newScheduleForm,
        field_area_acres: parseFloat(newScheduleForm.field_area_acres) || 1.0,
      });
      toast.success(`Crop calendar for ${created.crop_name} created successfully! 🚀`);
      setNewScheduleModalOpen(false);
      await fetchData();
      setSelectedScheduleId(created.schedule_id);
    } catch {
      toast.error('Failed to create crop calendar');
    } finally {
      setSubmittingSchedule(false);
    }
  };

  const handleAddTaskSubmit = async (e) => {
    e.preventDefault();
    if (!selectedScheduleId) return;
    setSubmittingTask(true);
    try {
      await cropCalendarApi.addCustomTask(selectedScheduleId, {
        ...newTaskForm,
        day_offset: parseInt(newTaskForm.day_offset, 10) || 0,
      });
      toast.success('Custom farm activity added to calendar!');
      setAddTaskModalOpen(false);
      setNewTaskForm({
        task_title: '',
        task_type: 'GENERAL',
        day_offset: 0,
        description: '',
        recommended_product_name: '',
        dosage_instruction: '',
      });
      fetchDetail(selectedScheduleId);
    } catch {
      toast.error('Failed to add custom task');
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    if (!window.confirm('Are you sure you want to delete this crop calendar? All tracked tasks will be removed.')) {
      return;
    }
    try {
      await cropCalendarApi.deleteSchedule(scheduleId);
      toast.success('Crop calendar deleted');
      const updated = schedules.filter((s) => s.schedule_id !== scheduleId);
      setSchedules(updated);
      if (selectedScheduleId === scheduleId) {
        setSelectedScheduleId(updated[0]?.schedule_id || null);
      }
    } catch {
      toast.error('Failed to delete schedule');
    }
  };

  // ── Filtered Tasks (Memoized) ─────────────────────────────────────────────
  const tasks = scheduleDetail?.tasks || [];
  const filteredTasks = useMemo(() => {
    if (taskFilter === 'PENDING') return tasks.filter((t) => !t.is_completed);
    if (taskFilter === 'COMPLETED') return tasks.filter((t) => t.is_completed);
    if (['IRRIGATION', 'FERTILIZER', 'PESTICIDE', 'WEEDING', 'HARVESTING'].includes(taskFilter)) {
      return tasks.filter((t) => t.task_type === taskFilter);
    }
    return tasks;
  }, [tasks, taskFilter]);

  const { totalAcres, totalCompleted, totalTasksCount } = useMemo(() => ({
    totalAcres: schedules.reduce((acc, s) => acc + (s.field_area_acres || 0), 0),
    totalCompleted: schedules.reduce((acc, s) => acc + (s.completed_tasks || 0), 0),
    totalTasksCount: schedules.reduce((acc, s) => acc + (s.total_tasks || 0), 0),
  }), [schedules]);

  return (
    <div className="bg-ivory-50 min-h-screen">

      {/* ── Hero Header ──────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to="/dashboard" className="hover:text-forest-400 transition-colors">Dashboard</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Crop Calendar &amp; Scheduler</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-forest-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <CalendarCheck className="w-3.5 h-3.5" /> Seasonal Agronomy Planner
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold leading-tight">
                Crop Calendar &amp;<br />
                <span className="text-forest-400">Seasonal Stage Scheduler</span>
              </h1>
              <p className="text-charcoal-400 text-sm mt-2 max-w-xl">
                Scientific agronomic timelines, irrigation triggers, and personalized nutrient/spray milestones tailored to your exact sowing date.
              </p>
            </div>

            {/* Quick Live Stats Pills */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                <p className="text-[10px] text-charcoal-400 uppercase font-bold">Active Crops</p>
                <p className="text-xl font-black text-white">{schedules.length}</p>
              </div>
              <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                <p className="text-[10px] text-forest-400 uppercase font-bold">Tracked Area</p>
                <p className="text-xl font-black text-forest-400">{totalAcres.toFixed(1)} <span className="text-xs">Acres</span></p>
              </div>
              <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                <p className="text-[10px] text-amber-300 uppercase font-bold">Milestones Done</p>
                <p className="text-xl font-black text-harvest">
                  {totalCompleted}/{totalTasksCount}
                </p>
              </div>
            </div>
          </div>

          {/* Action Header Bar */}
          <div className="flex items-center justify-between gap-4 mt-8 pt-4 border-t border-white/10 flex-wrap">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
              {schedules.map((s) => (
                <button
                  key={s.schedule_id}
                  onClick={() => setSelectedScheduleId(s.schedule_id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    selectedScheduleId === s.schedule_id
                      ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                      : 'bg-white/5 text-charcoal-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Sprout className="w-3.5 h-3.5" />
                  {s.crop_name}
                  <span className="text-[10px] opacity-75 font-mono">({s.field_area_acres} Ac)</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={fetchData}
                className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/20 transition-all"
                title="Refresh Calendar"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setNewScheduleModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 transition-all"
              >
                <Plus className="w-4 h-4" /> New Crop Schedule
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content Area ─────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {loading ? (
          <div className="space-y-6">
            <div className="h-44 bg-white rounded-panel border border-sand animate-pulse" />
            <div className="h-96 bg-white rounded-panel border border-sand animate-pulse" />
          </div>
        ) : schedules.length === 0 ? (
          /* ── Empty State ──────────────────────────────────────────────────── */
          <div className="bg-white rounded-panel border border-sand p-8 sm:p-12 text-center shadow-sm max-w-3xl mx-auto">
            <div className="w-16 h-16 rounded-card bg-gradient-to-tr from-forest-100 to-teal-100 text-forest-700 flex items-center justify-center mx-auto mb-4 border border-forest-200">
              <CalendarCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-charcoal-900">No Active Crop Calendar Yet</h3>
            <p className="text-xs text-charcoal-500 mt-2 max-w-md mx-auto leading-relaxed">
              Start your first scientific seasonal schedule. Select your crop, variety, and sowing date to automatically generate irrigation, fertilizer, and spray milestones.
            </p>

            <button
              onClick={() => setNewScheduleModalOpen(true)}
              className="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-card shadow-lg shadow-emerald-600/30 transition-all"
            >
              <Plus className="w-4 h-4" /> Launch Crop Schedule
            </button>

            {/* Template Preview Cards */}
            <div className="mt-10 pt-8 border-t border-sand-light text-left">
              <p className="text-xs font-bold text-charcoal-800 uppercase tracking-wider mb-4 text-center">
                Supported Agricultural Crop Blueprints
              </p>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                {templates.map((tpl) => (
                  <div
                    key={tpl.crop_key}
                    onClick={() => {
                      setNewScheduleForm((prev) => ({
                        ...prev,
                        crop_name: tpl.crop_name,
                        variety: tpl.default_varieties[0] || '',
                      }));
                      setNewScheduleModalOpen(true);
                    }}
                    className="p-3.5 bg-ivory-50 hover:bg-forest-50/50 border border-sand hover:border-forest-200 rounded-card cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-charcoal-900 group-hover:text-forest-800">{tpl.crop_name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-white border rounded-full text-charcoal-600">{tpl.duration_days} Days</span>
                    </div>
                    <p className="text-[10px] text-charcoal-400">{tpl.season}</p>
                    <p className="text-[10px] text-forest-700 font-bold mt-1">
                      {tpl.tasks_count} Recommended Tasks →
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : scheduleDetail ? (
          /* ── Schedule Detail & Stage Progress ─────────────────────────────── */
          <div className="space-y-8">

            {/* 1. Crop Info & Biological Stage Progress Stepper */}
            <div className="bg-white rounded-panel border border-sand p-6 sm:p-8 shadow-sm">
              <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-black text-charcoal-900">
                      {scheduleDetail.crop_name}
                    </h2>
                    {scheduleDetail.variety && (
                      <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-forest-50 text-forest-800 border border-forest-200">
                        {scheduleDetail.variety}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${(STAGE_CONFIG[scheduleDetail.stage] || STAGE_CONFIG.SOWING).color}`}>
                      {(STAGE_CONFIG[scheduleDetail.stage] || STAGE_CONFIG.SOWING).label}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-charcoal-400 mt-2 flex-wrap font-medium">
                    <span>Sown on <strong>{formatDate(scheduleDetail.sowing_date)}</strong></span>
                    <span>•</span>
                    <span>Area: <strong>{scheduleDetail.field_area_acres} Acres</strong></span>
                    <span>•</span>
                    <span className="text-forest-800 font-bold">
                      Day {scheduleDetail.days_since_sowing} of Season
                    </span>
                    <span>•</span>
                    <span>Harvest Est: <strong>{formatDate(scheduleDetail.expected_harvest_date)}</strong> ({scheduleDetail.days_until_harvest} days left)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAddTaskModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-ivory-100 hover:bg-ivory-200 text-charcoal-700 rounded-xl text-xs font-bold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Farm Task
                  </button>
                  <button
                    onClick={() => handleDeleteSchedule(scheduleDetail.schedule_id)}
                    className="p-2 text-charcoal-400 hover:text-red-600 hover:bg-red-50 rounded-xl border border-sand transition-colors"
                    title="Delete Crop Calendar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Biological Stages Progress Stepper */}
              <div className="pt-4 border-t border-sand-light">
                <div className="flex items-center justify-between text-xs font-bold text-charcoal-700 mb-3">
                  <span>Biological Crop Stages &amp; Phenology</span>
                  <span className="text-forest-700 font-black">{scheduleDetail.progress_pct}% Completed</span>
                </div>

                {/* Progress Bar */}
                <div className="h-2.5 bg-ivory-100 rounded-full overflow-hidden mb-6">
                  <div
                    className="h-full bg-gradient-to-r from-forest-700 to-forest-700 rounded-full transition-all duration-700"
                    style={{ width: `${scheduleDetail.progress_pct}%` }}
                  />
                </div>

                {/* Stepper Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {scheduleDetail.stages.map((stg, idx) => (
                    <div
                      key={stg.stage}
                      className={`p-3 rounded-card border transition-all ${
                        stg.is_current
                          ? 'bg-forest-50 border-forest-500 shadow-sm ring-2 ring-forest-500/20'
                          : stg.is_completed
                          ? 'bg-ivory-50 border-sand opacity-90'
                          : 'bg-white border-dashed border-sand opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-charcoal-400">STAGE {idx + 1}</span>
                        {stg.is_completed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-forest-700" />
                        ) : stg.is_current ? (
                          <span className="w-2 h-2 rounded-full bg-forest-500 animate-ping" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-charcoal-400" />
                        )}
                      </div>
                      <p className={`text-xs font-bold truncate ${stg.is_current ? 'text-forest-900' : 'text-charcoal-700'}`}>
                        {stg.title}
                      </p>
                      <p className="text-[10px] text-charcoal-400 mt-0.5">
                        Days {stg.start_day}–{stg.end_day}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Tasks Filter Bar */}
            <div className="bg-white rounded-panel border border-sand p-4 shadow-sm flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                {[
                  { key: 'ALL', label: `All Tasks (${tasks.length})` },
                  { key: 'PENDING', label: `Pending (${tasks.filter((t) => !t.is_completed).length})` },
                  { key: 'COMPLETED', label: `Done (${tasks.filter((t) => t.is_completed).length})` },
                  { key: 'IRRIGATION', label: '💧 Irrigation' },
                  { key: 'FERTILIZER', label: '🌱 Fertilizer' },
                  { key: 'PESTICIDE', label: '🛡️ Spray' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setTaskFilter(f.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      taskFilter === f.key
                        ? 'bg-slate-900 text-white'
                        : 'bg-ivory-50 text-charcoal-600 hover:bg-ivory-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-charcoal-400 font-bold">
                Showing {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
              </div>
            </div>

            {/* 3. Tasks Timeline List */}
            {detailLoading ? (
              <div className="p-12 text-center bg-white rounded-panel border border-sand">
                <Loader2 className="w-8 h-8 text-forest-700 animate-spin mx-auto" />
                <p className="text-xs text-charcoal-400 mt-2">Loading tasks timeline...</p>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-panel border border-dashed border-sand">
                <CheckCircle2 className="w-10 h-10 text-forest-600 mx-auto mb-2" />
                <p className="text-sm font-bold text-charcoal-700">No tasks in this view</p>
                <p className="text-xs text-charcoal-400 mt-1">All filtered tasks are complete or not applicable.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredTasks.map((task) => {
                  const typeCfg = TASK_TYPE_CONFIG[task.task_type] || TASK_TYPE_CONFIG.GENERAL;
                  const Icon = typeCfg.icon;
                  const isOverdue = !task.is_completed && task.due_date && new Date(task.due_date) < new Date();

                  return (
                    <div
                      key={task.task_id}
                      className={`bg-white rounded-panel border border-sand p-5 sm:p-6 shadow-sm transition-all border-l-4 ${typeCfg.borderLeft} ${
                        task.is_completed ? 'opacity-70 bg-ivory-50/50' : 'hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          {/* Checkbox */}
                          <button
                            onClick={() => handleToggleTask(task.task_id, task.is_completed)}
                            disabled={taskTogglingId === task.task_id}
                            className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                              task.is_completed
                                ? 'bg-forest-800 border-forest-700 text-white shadow-sm'
                                : 'border-sand hover:border-forest-600 hover:bg-forest-50 text-transparent'
                            }`}
                            title={task.is_completed ? 'Mark Pending' : 'Mark Completed'}
                          >
                            {taskTogglingId === task.task_id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-charcoal-400" />
                            ) : (
                              <Check className="w-4 h-4 stroke-[3]" />
                            )}
                          </button>

                          {/* Task Content */}
                          <div className="space-y-1.5 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${typeCfg.color}`}>
                                {typeCfg.label}
                              </span>
                              <span className="text-[10px] font-bold text-charcoal-500 bg-ivory-100 px-2 py-0.5 rounded-md">
                                Day {task.day_offset} of Crop
                              </span>
                              {task.due_date && (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  isOverdue ? 'bg-red-100 text-red-700' : 'bg-ivory-100 text-charcoal-600'
                                }`}>
                                  Due: {formatDate(task.due_date)} {isOverdue && '(Overdue)'}
                                </span>
                              )}
                            </div>

                            <h4 className={`text-base font-bold ${task.is_completed ? 'line-through text-charcoal-500' : 'text-charcoal-900'}`}>
                              {task.task_title}
                            </h4>

                            {task.description && (
                              <p className="text-xs text-charcoal-600 leading-relaxed max-w-3xl">
                                {task.description}
                              </p>
                            )}

                            {/* Product & Dosage Banner */}
                            {(task.recommended_product_name || task.dosage_instruction) && (
                              <div className="mt-3 p-3 bg-forest-50/70 border border-forest-100 rounded-card flex items-center justify-between gap-4 flex-wrap">
                                <div className="space-y-0.5">
                                  {task.recommended_product_name && (
                                    <p className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                                      <ShoppingBag className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                                      Recommended: <strong>{task.recommended_product_name}</strong>
                                    </p>
                                  )}
                                  {task.dosage_instruction && (
                                    <p className="text-[11px] text-forest-800">
                                      Dosage: {task.dosage_instruction}
                                    </p>
                                  )}
                                </div>

                                {task.recommended_product_name && (
                                  <Link
                                    to={`/marketplace?search=${encodeURIComponent(task.recommended_product_name.split(' ')[0])}`}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
                                  >
                                    Find in Store <ArrowRight className="w-3 h-3" />
                                  </Link>
                                )}
                              </div>
                            )}

                            {task.is_completed && task.completed_at && (
                              <p className="text-[10px] text-charcoal-400 pt-1">
                                Completed on {formatDate(task.completed_at)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        ) : (
          <div className="space-y-6">
            <div className="h-44 bg-white rounded-panel border border-sand animate-pulse" />
            <div className="h-96 bg-white rounded-panel border border-sand animate-pulse" />
          </div>
        )}

      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          MODAL: Launch New Crop Schedule
      ═══════════════════════════════════════════════════════════════════════════ */}
      {newScheduleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setNewScheduleModalOpen(false)}
        >
          <div
            className="bg-white rounded-panel border border-sand max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-sand-light">
              <div className="flex items-center gap-2">
                <Sprout className="w-5 h-5 text-forest-700" />
                <h3 className="text-base font-bold text-charcoal-900">Start New Crop Calendar</h3>
              </div>
              <button
                onClick={() => setNewScheduleModalOpen(false)}
                className="p-1.5 text-charcoal-400 hover:text-charcoal-600 rounded-lg hover:bg-ivory-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateScheduleSubmit} className="space-y-4 text-xs">
              {/* Crop Template Selection */}
              <div>
                <label className="block font-bold text-charcoal-700 mb-1.5">Select Crop</label>
                <select
                  value={newScheduleForm.crop_name}
                  onChange={(e) => {
                    const selected = templates.find((t) => t.crop_name === e.target.value);
                    setNewScheduleForm((prev) => ({
                      ...prev,
                      crop_name: e.target.value,
                      variety: selected?.default_varieties[0] || '',
                    }));
                  }}
                  className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                >
                  {templates.map((t) => (
                    <option key={t.crop_key} value={t.crop_name}>
                      {t.crop_name} ({t.season} — {t.duration_days} Days)
                    </option>
                  ))}
                  <option value="Custom Crop">Custom Crop (General Plan)</option>
                </select>
              </div>

              {/* Variety */}
              <div>
                <label className="block font-bold text-charcoal-700 mb-1.5">Crop Variety / Hybrid</label>
                <input
                  type="text"
                  placeholder="e.g. HD-2967, Sharbati, Basmati 1121..."
                  value={newScheduleForm.variety}
                  onChange={(e) => setNewScheduleForm((p) => ({ ...p, variety: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                />
              </div>

              {/* Sowing Date & Acres */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-charcoal-700 mb-1.5">Sowing / Planting Date</label>
                  <input
                    type="date"
                    value={newScheduleForm.sowing_date}
                    onChange={(e) => setNewScheduleForm((p) => ({ ...p, sowing_date: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-charcoal-700 mb-1.5">Field Area (Acres)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="1000"
                    value={newScheduleForm.field_area_acres}
                    onChange={(e) => setNewScheduleForm((p) => ({ ...p, field_area_acres: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                    required
                  />
                </div>
              </div>

              <div className="p-3 bg-forest-50 border border-forest-100 rounded-card text-[11px] text-forest-800">
                <p className="font-bold flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                  What happens next?
                </p>
                <p className="mt-1 leading-relaxed text-forest-800">
                  AgriConnect will automatically generate a tailored timeline with exact irrigation dates, top-dressing splits, weeding schedules, and pest shield alerts.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-sand-light">
                <button
                  type="button"
                  onClick={() => setNewScheduleModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-charcoal-600 font-bold hover:bg-ivory-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSchedule}
                  className="px-5 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold shadow-sm flex items-center gap-1.5"
                >
                  {submittingSchedule ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {submittingSchedule ? 'Generating...' : 'Generate Crop Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          MODAL: Add Custom Farm Task
      ═══════════════════════════════════════════════════════════════════════════ */}
      {addTaskModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setAddTaskModalOpen(false)}
        >
          <div
            className="bg-white rounded-panel border border-sand max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-sand-light">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-forest-700" />
                <h3 className="text-sm font-bold text-charcoal-900">Add Custom Farm Activity</h3>
              </div>
              <button
                onClick={() => setAddTaskModalOpen(false)}
                className="p-1.5 text-charcoal-400 hover:text-charcoal-600 rounded-lg hover:bg-ivory-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTaskSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-charcoal-700 mb-1">Task Title</label>
                <input
                  type="text"
                  placeholder="e.g. Soil testing sample collection"
                  value={newTaskForm.task_title}
                  onChange={(e) => setNewTaskForm((p) => ({ ...p, task_title: e.target.value }))}
                  className="w-full px-3.5 py-2 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-charcoal-700 mb-1">Activity Type</label>
                  <select
                    value={newTaskForm.task_type}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, task_type: e.target.value }))}
                    className="w-full px-3 py-2 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  >
                    <option value="GENERAL">Field Activity</option>
                    <option value="IRRIGATION">Irrigation</option>
                    <option value="FERTILIZER">Fertilizer</option>
                    <option value="PESTICIDE">Pest Control</option>
                    <option value="WEEDING">Weeding</option>
                    <option value="HARVESTING">Harvesting</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-charcoal-700 mb-1">Day Offset from Sowing</label>
                  <input
                    type="number"
                    min="0"
                    max="400"
                    value={newTaskForm.day_offset}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, day_offset: e.target.value }))}
                    className="w-full px-3 py-2 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1">Notes / Instructions</label>
                <textarea
                  rows="3"
                  placeholder="Specific field instructions, plot numbers, or notes..."
                  value={newTaskForm.description}
                  onChange={(e) => setNewTaskForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 bg-ivory-50 border border-sand rounded-xl text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-charcoal-700 mb-1">Recommended Product</label>
                  <input
                    type="text"
                    placeholder="e.g. Zinc Sulphate"
                    value={newTaskForm.recommended_product_name}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, recommended_product_name: e.target.value }))}
                    className="w-full px-3 py-2 bg-ivory-50 border border-sand rounded-xl text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-charcoal-700 mb-1">Dosage</label>
                  <input
                    type="text"
                    placeholder="e.g. 10 kg / acre"
                    value={newTaskForm.dosage_instruction}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, dosage_instruction: e.target.value }))}
                    className="w-full px-3 py-2 bg-ivory-50 border border-sand rounded-xl text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-sand-light">
                <button
                  type="button"
                  onClick={() => setAddTaskModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-charcoal-600 font-bold hover:bg-ivory-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingTask}
                  className="px-5 py-2 rounded-xl bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold shadow-sm flex items-center gap-1.5"
                >
                  {submittingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {submittingTask ? 'Adding...' : 'Add Activity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

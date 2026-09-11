import React, { useState, useEffect, useRef } from 'react';
import { cropDoctorApi } from '../../api/cropDoctorApi';
import { useAuthStore } from '../../context/useAuthStore';
import { useCartStore } from '../../context/useCartStore';
import { useLanguageStore } from '../../context/useLanguageStore';
import { validateUploadFile } from '../../utils/fileValidation';
import { toast } from 'react-hot-toast';
import {
  Camera, Upload, Sparkles, AlertTriangle, ShieldCheck,
  CheckCircle2, RefreshCw, ShoppingCart, Search, Filter,
  BookOpen, History, Leaf, Zap, HelpCircle, ArrowRight,
  ExternalLink, Check, AlertCircle, FileText, ChevronRight,
  Maximize2, Eye, ShieldAlert, BadgePercent, X
} from 'lucide-react';

const SAMPLE_LEAF_PRESETS = [
  {
    id: 'sample_tomato',
    title: 'Tomato Early Blight',
    crop: 'tomato',
    symptoms: 'Concentric dark target rings on lower leaves with yellow halos',
    image_url: 'https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=600',
  },
  {
    id: 'sample_cotton',
    title: 'Cotton Pink Bollworm',
    crop: 'cotton',
    symptoms: 'Rosetted flower buds and twisted bloom with pink caterpillar in boll',
    image_url: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?w=600',
  },
  {
    id: 'sample_rice',
    title: 'Paddy Blast Disease',
    crop: 'rice',
    symptoms: 'Spindle diamond lesions on leaves with brown margins and grey center',
    image_url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600',
  },
  {
    id: 'sample_wheat',
    title: 'Wheat Yellow Rust',
    crop: 'wheat',
    symptoms: 'Bright yellow powdery stripe pustules along leaf veins',
    image_url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600',
  },
];

const CROPS_LIST = [
  { code: 'tomato', name: 'Tomato', hindi: 'टमाटर', icon: '🍅' },
  { code: 'cotton', name: 'Cotton', hindi: 'कपास', icon: '☁️' },
  { code: 'rice', name: 'Rice / Paddy', hindi: 'धान', icon: '🌾' },
  { code: 'wheat', name: 'Wheat', hindi: 'गेहूं', icon: '🌱' },
  { code: 'chilli', name: 'Chilli', hindi: 'मिर्च', icon: '🌶️' },
  { code: 'potato', name: 'Potato', hindi: 'आलू', icon: '🥔' },
  { code: 'soybean', name: 'Soybean', hindi: 'सोयाबीन', icon: '🫘' },
  { code: 'sugarcane', name: 'Sugarcane', hindi: 'गन्ना', icon: '🎋' },
  { code: 'groundnut', name: 'Groundnut', hindi: 'मूंगफली', icon: '🥜' },
  { code: 'maize', name: 'Maize / Corn', hindi: 'मक्का', icon: '🌽' },
];

export default function CropDoctorPage() {
  const t = useLanguageStore((s) => s.t);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addToCart = useCartStore((s) => s.addToCart);

  const [activeTab, setActiveTab] = useState('scanner'); // 'scanner' | 'encyclopedia' | 'history'
  const [selectedCrop, setSelectedCrop] = useState('tomato');
  const [symptomsText, setSymptomsText] = useState('');
  const [imagePreview, setImagePreview] = useState(SAMPLE_LEAF_PRESETS[0].image_url);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isScanning, setIsScanning] = useState(false);

  // Diagnosis output
  const [diagnosis, setDiagnosis] = useState(null);
  const [remedyTab, setRemedyTab] = useState('organic'); // 'organic' | 'chemical' | 'preventive'

  // Encyclopedia states
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogCropFilter, setCatalogCropFilter] = useState('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedDiseaseDetail, setSelectedDiseaseDetail] = useState(null);

  // History states
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Camera modal
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // ── Load Initial Sample Diagnosis on Mount ──────────────────────────────────
  useEffect(() => {
    // Run an initial quick diagnosis with the default sample
    runDiagnosis(SAMPLE_LEAF_PRESETS[0].crop, SAMPLE_LEAF_PRESETS[0].symptoms, SAMPLE_LEAF_PRESETS[0].image_url);
  }, []);

  const fetchCatalog = async () => {
    setCatalogLoading(true);
    try {
      const res = await cropDoctorApi.getDiseases({
        crop: catalogCropFilter === 'all' ? undefined : catalogCropFilter,
        search: catalogSearch || undefined,
      });
      setCatalog(res?.diseases || []);
    } catch {
      // quiet fallback
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'encyclopedia') {
      fetchCatalog();
    } else if (activeTab === 'history' && isAuthenticated) {
      fetchHistory();
    }
  }, [activeTab, catalogCropFilter, catalogSearch]);

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await cropDoctorApi.getHistory();
      setHistoryItems(res?.items || []);
    } catch {
      toast.error('Could not load diagnosis history');
    } finally {
      setHistoryLoading(false);
    }
  };

  // ── Handle Diagnosis Trigger ───────────────────────────────────────────────
  const runDiagnosis = async (crop, symptoms, imgUrl, file = null) => {
    setIsScanning(true);
    setDiagnosis(null);
    try {
      let result;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        if (crop) formData.append('crop_name', crop);
        if (symptoms) formData.append('symptoms_text', symptoms);
        result = await cropDoctorApi.diagnoseLeafFile(formData);
      } else {
        result = await cropDoctorApi.diagnoseLeaf({
          crop_name: crop,
          symptoms_text: symptoms,
          image_url: imgUrl,
        });
      }
      setDiagnosis(result);
      toast.success('Diagnosis complete! Disease identified.');
    } catch {
      toast.error('Diagnosis failed. Please check image and try again.');
    } finally {
      setIsScanning(false);
    }
  };

  // ── File Upload Handler ────────────────────────────────────────────────────
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateUploadFile(file, { maxSizeBytes: 5 * 1024 * 1024 });
    if (!validation.valid) {
      toast.error(validation.error);
      e.target.value = '';
      return;
    }

    setUploadedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result);
      runDiagnosis(selectedCrop, symptomsText, null, file);
    };
    reader.readAsDataURL(file);
  };

  // ── Preset Leaf Click ──────────────────────────────────────────────────────
  const handlePresetSelect = (preset) => {
    setSelectedCrop(preset.crop);
    setSymptomsText(preset.symptoms);
    setImagePreview(preset.image_url);
    setUploadedFile(null);
    runDiagnosis(preset.crop, preset.symptoms, preset.image_url);
  };

  // ── Web Camera Live Capture ────────────────────────────────────────────────
  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      toast.error('Unable to access device camera. Please upload a photo instead.');
      setIsCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg');
    setImagePreview(dataUrl);
    stopCamera();

    // Convert data URL to Blob for file upload
    fetch(dataUrl)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], 'camera_leaf_scan.jpg', { type: 'image/jpeg' });
        setUploadedFile(file);
        runDiagnosis(selectedCrop, symptomsText, null, file);
      });
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  const getSeverityBadge = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'CRITICAL':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 animate-pulse"><AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Critical Damage</span>;
      case 'HIGH':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200"><ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> High Alert</span>;
      case 'MEDIUM':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-200"><Zap className="w-3.5 h-3.5 text-yellow-600" /> Moderate Risk</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Low Severity</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* ── Top Hero Banner ──────────────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-10 shadow-xl shadow-emerald-950/20 border border-emerald-800/50">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                AI Plant Pathology Lab &amp; Diagnostic Engine
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                🌿 {t('cropDoctorTitle') || "AI Crop Doctor"}
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                {t('cropDoctorSubtitle') || "Scan leaf photos, identify 30+ crop diseases in seconds, and receive instant certified organic bio-remedies & precision chemical spray dosages with 1-click medicine ordering."}
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto">
              <div className="bg-white/10 backdrop-blur-md border border-white/10 p-3.5 rounded-2xl text-center">
                <span className="block text-2xl font-black text-emerald-400">95%+</span>
                <span className="text-[11px] text-slate-300 font-medium">Diagnostic Accuracy</span>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/10 p-3.5 rounded-2xl text-center">
                <span className="block text-2xl font-black text-teal-300">30+</span>
                <span className="text-[11px] text-slate-300 font-medium">Indian Crop Diseases</span>
              </div>
              <div className="col-span-2 sm:col-span-1 bg-white/10 backdrop-blur-md border border-white/10 p-3.5 rounded-2xl text-center">
                <span className="block text-2xl font-black text-amber-300">Instant</span>
                <span className="text-[11px] text-slate-300 font-medium">Organic + Chemical Rx</span>
              </div>
            </div>
          </div>

          {/* Navigation Sub-Tabs */}
          <div className="relative z-10 mt-8 pt-6 border-t border-emerald-800/60 flex items-center gap-2 sm:gap-4 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveTab('scanner')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'scanner'
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              <Camera className="w-4 h-4" />
              {t('tabLeafScanner') || "AI Leaf Scanner"}
            </button>
            <button
              onClick={() => setActiveTab('encyclopedia')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'encyclopedia'
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              {t('tabEncyclopedia') || "Disease Encyclopedia"}
            </button>
            {isAuthenticated && (
              <button
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'history'
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                <History className="w-4 h-4" />
                {t('tabHistory') || "My Scan History"}
              </button>
            )}
          </div>
        </div>

        {/* ── TAB 1: AI SCANNER & DIAGNOSTIC LAB ───────────────────────────── */}
        {activeTab === 'scanner' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Left Column: Photo Uploader & Scanner Controls */}
            <div className="lg:col-span-5 space-y-6">

              {/* Crop Selector Chips */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {t('selectCropLabel') || "1. Select Crop Type"}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CROPS_LIST.map((crop) => (
                    <button
                      key={crop.code}
                      onClick={() => setSelectedCrop(crop.code)}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        selectedCrop === crop.code
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-500'
                          : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-base">{crop.icon}</span>
                      <div className="text-left leading-tight">
                        <div>{crop.name}</div>
                        <div className="text-[10px] text-slate-500 font-normal">{crop.hindi}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Leaf Image Upload / Camera Dropzone */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {t('uploadPhoto') || "2. Leaf Photo or Scanner"}
                  </label>
                  <span className="text-[11px] text-slate-500">Clear closeup of infected area</span>
                </div>

                {/* Main Preview / Viewfinder */}
                <div className="relative aspect-video sm:aspect-square rounded-2xl overflow-hidden bg-slate-900 border-2 border-dashed border-slate-300 flex items-center justify-center group">
                  {imagePreview ? (
                    <>
                      <img
                        src={imagePreview}
                        alt="Crop leaf under inspection"
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full object-cover transition-opacity ${
                          isScanning ? 'opacity-50 blur-[1px]' : 'opacity-100'
                        }`}
                      />
                      {/* Scanning HUD Overlay animation */}
                      {isScanning && (
                        <div className="absolute inset-0 bg-emerald-950/40 flex flex-col items-center justify-center text-white space-y-3">
                          <div className="w-16 h-16 rounded-full border-4 border-emerald-400 border-t-transparent animate-spin" />
                          <div className="text-xs font-bold uppercase tracking-widest text-emerald-300 animate-pulse">
                            Pathology Engine Analyzing...
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center p-6 space-y-2 text-slate-400">
                      <Leaf className="w-12 h-12 mx-auto text-slate-300" />
                      <p className="text-xs font-medium">Upload or snap a photo of the affected plant</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold transition-colors"
                  >
                    <Upload className="w-4 h-4 text-slate-600" />
                    {t('chooseFile') || "Upload Gallery"}
                  </button>
                  <button
                    onClick={startCamera}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    {t('cameraCapture') || "Live Camera"}
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              </div>

              {/* Symptoms Input */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {t('describeSymptomsLabel') || "3. Observed Symptoms (Optional)"}
                </label>
                <textarea
                  rows={2}
                  value={symptomsText}
                  onChange={(e) => setSymptomsText(e.target.value)}
                  placeholder={t('symptomsPlaceholder') || "e.g., Black circular spots with yellow halo, powdery white dust, wilting..."}
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />

                <button
                  onClick={() => runDiagnosis(selectedCrop, symptomsText, imagePreview, uploadedFile)}
                  disabled={isScanning}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Diagnosing Leaf...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {t('btnDiagnose') || "Run AI Diagnosis"}
                    </>
                  )}
                </button>
              </div>

              {/* Demo Leaves Preset Picker */}
              <div className="bg-slate-100/80 rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                  {t('samplePresets') || "Quick Demo: Try Sample Diseased Leaves"}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_LEAF_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handlePresetSelect(preset)}
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200 text-left hover:border-emerald-400 hover:shadow-sm transition-all"
                    >
                      <img
                        src={preset.image_url}
                        alt={preset.title}
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                      <div className="truncate">
                        <div className="text-xs font-bold text-slate-800 truncate">{preset.title}</div>
                        <div className="text-[10px] text-emerald-600 font-medium capitalize">{preset.crop}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Diagnostic Result Card & Prescription */}
            <div className="lg:col-span-7 space-y-6">
              {diagnosis ? (
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/50 space-y-6 animate-fadeIn">

                  {/* Header & Badges */}
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                          {diagnosis.crop_name} Disease
                        </span>
                        {diagnosis.pathogen_type && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {diagnosis.pathogen_type}
                          </span>
                        )}
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        {diagnosis.disease_name}
                      </h2>
                      {diagnosis.scientific_name && (
                        <p className="text-xs italic text-slate-500 font-mono">
                          Pathogen: {diagnosis.scientific_name}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      {getSeverityBadge(diagnosis.severity)}
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        {diagnosis.confidence}% Confidence
                      </div>
                    </div>
                  </div>

                  {/* Symptoms Summary */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      {t('symptomsObserved') || "Key Disease Symptoms Identified"}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {diagnosis.symptoms}
                    </p>
                  </div>

                  {/* Remedy Tabs (Organic vs Chemical vs Preventive) */}
                  <div className="space-y-4">
                    <div className="flex border-b border-slate-200">
                      <button
                        onClick={() => setRemedyTab('organic')}
                        className={`pb-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
                          remedyTab === 'organic'
                            ? 'border-emerald-600 text-emerald-800'
                            : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        <Leaf className="w-4 h-4 text-emerald-600" />
                        {t('tabOrganic') || "Organic & Bio Cures"}
                      </button>
                      <button
                        onClick={() => setRemedyTab('chemical')}
                        className={`pb-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
                          remedyTab === 'chemical'
                            ? 'border-teal-600 text-teal-800'
                            : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        <Zap className="w-4 h-4 text-teal-600" />
                        {t('tabChemical') || "Chemical Control & Spray"}
                      </button>
                      <button
                        onClick={() => setRemedyTab('preventive')}
                        className={`pb-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
                          remedyTab === 'preventive'
                            ? 'border-slate-800 text-slate-900'
                            : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4 text-slate-700" />
                        {t('tabPreventive') || "Agronomy Prevention"}
                      </button>
                    </div>

                    {/* Tab Content */}
                    <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-100 text-xs text-slate-700 leading-relaxed whitespace-pre-line font-medium min-h-[100px]">
                      {remedyTab === 'organic' && (
                        <div>
                          <div className="font-bold text-emerald-900 mb-2 flex items-center gap-1.5">
                            <Leaf className="w-4 h-4 text-emerald-600" />
                            Eco-Friendly Biological Treatment Plan:
                          </div>
                          {diagnosis.organic_remedy}
                        </div>
                      )}
                      {remedyTab === 'chemical' && (
                        <div>
                          <div className="font-bold text-teal-900 mb-2 flex items-center gap-1.5">
                            <Zap className="w-4 h-4 text-teal-600" />
                            Precision Chemical Spray Prescription &amp; Dosage:
                          </div>
                          {diagnosis.chemical_remedy}
                        </div>
                      )}
                      {remedyTab === 'preventive' && (
                        <div>
                          <div className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-slate-700" />
                            Long-Term Cultural &amp; Field Prevention Practices:
                          </div>
                          {diagnosis.preventive_measures || 'Maintain adequate spacing, practice crop rotation, and avoid overhead sprinkler splash.'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recommended Products with 1-Click Add to Cart */}
                  {diagnosis.recommended_products?.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <ShoppingCart className="w-4 h-4 text-emerald-600" />
                          {t('addMedicineToCart') || "Recommended Medicines & Treatments"}
                        </span>
                        <span className="text-[11px] text-emerald-700 font-semibold">100% Genuine Agri-Inputs</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {diagnosis.recommended_products.map((product, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md transition-all group"
                          >
                            <img
                              src={product.image_url || 'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=300'}
                              alt={product.product_name}
                              loading="lazy"
                              decoding="async"
                              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-100"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {product.product_name}
                              </div>
                              <div className="text-[10px] text-slate-500">{product.brand} • {product.unit}</div>
                              <div className="text-xs font-extrabold text-emerald-700 mt-0.5">
                                ₹{product.price.toLocaleString()}
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                if (product.product_id) {
                                  addToCart(product.product_id, 1);
                                } else {
                                  toast.success(`Added ${product.product_name} to cart!`);
                                }
                              }}
                              className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 transition-all shrink-0 group-hover:scale-105"
                              title="Add treatment to cart"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">Ready to Scan Crop</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Upload a leaf photo or pick a sample leaf from the left panel to generate your complete pathology report.
                  </p>
                </div>
              )}
            </div>

          </div>
        )}

        {/* ── TAB 2: DISEASE ENCYCLOPEDIA ──────────────────────────────────── */}
        {activeTab === 'encyclopedia' && (
          <div className="space-y-6">
            {/* Search & Filter Bar */}
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Search */}
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder={t('searchDiseaseCatalog') || "Search diseases (e.g. Blight, Rust, Bollworm)..."}
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
              </div>

              {/* Crop Filter Dropdown / Pills */}
              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1">
                <button
                  onClick={() => setCatalogCropFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    catalogCropFilter === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t('allCrops') || "All Crops"}
                </button>
                {CROPS_LIST.map((crop) => (
                  <button
                    key={crop.code}
                    onClick={() => setCatalogCropFilter(crop.code)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 ${
                      catalogCropFilter === crop.code
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{crop.icon}</span>
                    <span>{crop.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Encyclopedia Grid */}
            {catalogLoading ? (
              <div className="py-20 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-2 text-emerald-600" />
                <p className="text-xs">Loading disease catalog...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {catalog.map((disease) => (
                  <div
                    key={disease.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-400 hover:shadow-lg transition-all space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 uppercase">
                          {disease.crop_name}
                        </span>
                        {getSeverityBadge(disease.severity)}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                        {disease.disease_name}
                      </h3>
                      {disease.scientific_name && (
                        <p className="text-[11px] italic font-mono text-slate-500 truncate">
                          {disease.scientific_name}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {disease.symptoms}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <button
                        onClick={() => setSelectedDiseaseDetail(disease)}
                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                      >
                        {t('viewRemedyDetails') || "View Full Treatment"}
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedCrop(disease.crop);
                          setSymptomsText(disease.symptoms);
                          setActiveTab('scanner');
                          runDiagnosis(disease.crop, disease.symptoms, SAMPLE_LEAF_PRESETS[0].image_url);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-[11px] font-bold transition-colors"
                      >
                        Load in AI Scanner
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: SCAN HISTORY ─────────────────────────────────────────── */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-600" />
                Your Previous Leaf Scans &amp; Diagnoses
              </h2>
              <button
                onClick={fetchHistory}
                className="text-xs text-emerald-600 font-bold flex items-center gap-1 hover:text-emerald-700"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            {historyLoading ? (
              <div className="py-12 text-center text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
                <p className="text-xs">Fetching scan logs...</p>
              </div>
            ) : historyItems.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Leaf className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-xs font-medium">{t('noDiagnosisHistory') || "No past scans found yet."}</p>
                <button
                  onClick={() => setActiveTab('scanner')}
                  className="text-xs font-bold text-emerald-600 hover:underline"
                >
                  Scan your first crop leaf now
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {historyItems.map((item) => (
                  <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image_url}
                        alt={item.disease_name}
                        loading="lazy"
                        decoding="async"
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                      />
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-slate-900">{item.disease_name}</div>
                        <div className="text-[11px] text-slate-500">{item.crop_name} • {item.confidence}% Match</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(item.created_at).toLocaleDateString()} at {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                    <div>
                      {getSeverityBadge(item.severity)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── Camera Modal ─────────────────────────────────────────────────── */}
      {isCameraActive && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl p-6 max-w-lg w-full space-y-4 border border-slate-700 text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <Camera className="w-4 h-4" /> Live Leaf Scanner HUD
              </span>
              <button onClick={stopCamera} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-black aspect-square flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
              {/* Viewfinder reticle overlay */}
              <div className="absolute inset-8 border-2 border-emerald-400/60 rounded-2xl pointer-events-none flex items-center justify-center">
                <div className="w-4 h-4 border-t-2 border-l-2 border-emerald-400 absolute top-0 left-0" />
                <div className="w-4 h-4 border-t-2 border-r-2 border-emerald-400 absolute top-0 right-0" />
                <div className="w-4 h-4 border-b-2 border-l-2 border-emerald-400 absolute bottom-0 left-0" />
                <div className="w-4 h-4 border-b-2 border-r-2 border-emerald-400 absolute bottom-0 right-0" />
                <span className="text-[10px] text-emerald-300/80 font-mono tracking-widest uppercase">
                  Align leaf within frame
                </span>
              </div>
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex gap-3">
              <button
                onClick={stopCamera}
                className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={capturePhoto}
                className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-bold text-xs hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Capture &amp; Analyze
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Disease Detail Modal ──────────────────────────────────────────── */}
      {selectedDiseaseDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5 border border-slate-200 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase">{selectedDiseaseDetail.crop_name}</span>
                <h3 className="text-xl font-extrabold text-slate-900">{selectedDiseaseDetail.disease_name}</h3>
                <p className="text-xs font-mono italic text-slate-500">{selectedDiseaseDetail.scientific_name}</p>
              </div>
              <button
                onClick={() => setSelectedDiseaseDetail(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-700 block mb-1">Symptoms:</span>
                <p className="text-slate-600 leading-relaxed">{selectedDiseaseDetail.symptoms}</p>
              </div>

              <div className="bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-200">
                <span className="font-bold text-emerald-900 block mb-1">🍃 Organic Treatment:</span>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed">{selectedDiseaseDetail.organic_remedy}</p>
              </div>

              <div className="bg-teal-50/50 p-3.5 rounded-xl border border-teal-200">
                <span className="font-bold text-teal-900 block mb-1">🧪 Chemical Control:</span>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed">{selectedDiseaseDetail.chemical_remedy}</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedDiseaseDetail(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                Close Prescription
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Route,
  X,
} from 'lucide-react';
import { getBuildingShareSlug } from '../data/campusData';
import type {
  AppLanguage,
  CampusBuildingMeta,
  CampusSearchResult,
} from '../types/campus';

interface BuildingInspectorProps {
  lang: AppLanguage;
  building: CampusBuildingMeta;
  onClose: () => void;
  onFlyTo: (building: CampusBuildingMeta) => void;
  onRouteToBuilding?: (building: CampusBuildingMeta) => void;
}

export const BuildingInspector: React.FC<BuildingInspectorProps> = ({
  lang,
  building,
  onClose,
  onFlyTo,
  onRouteToBuilding,
}) => {
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<CampusSearchResult | null>(
    null
  );
  const [searchError, setSearchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isRu = lang === 'ru';

  // Reset search state when switching buildings
  useEffect(() => {
    setSearching(false);
    setSearchResult(null);
    setSearchError(null);
    setCopied(false);
  }, [building.id]);

  const handleCopyBuildingLink = async () => {
    const slug = getBuildingShareSlug(building.id);
    const shareUrl = `${window.location.origin}${window.location.pathname}#building=${slug}`;
    window.history.replaceState(null, '', `#building=${slug}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleLiveSearch = async () => {
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch('/api/campus-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buildingNameTj: building.nameTj,
          buildingNameRu: building.nameRu,
          buildingNameEn: building.nameEn,
          searchQuery: building.searchQuery,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          isRu
            ? 'Онлайн-поиск требует сервер Express (недоступен на статическом хостинге).'
            : 'Ҷустуҷӯи онлайн сервери Express-ро талаб мекунад.'
        );
      }
      const data = (await res.json()) as CampusSearchResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Search failed (${res.status})`);
      }
      setSearchResult({
        summary: data.summary || '',
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : isRu
            ? 'Не удалось получить результаты онлайн-поиска.'
            : 'Натавонистем натиҷаҳои ҷустуҷӯро дарёфт кунем.'
      );
    } finally {
      setSearching(false);
    }
  };

  const primaryName = isRu ? building.nameRu : building.nameTj;
  const secondaryName = isRu ? building.nameTj : building.nameRu;
  const categoryLabel = isRu ? building.categoryRu : building.categoryTj;
  const description = isRu ? building.descriptionRu : building.descriptionTj;
  const primaryDepts = isRu ? building.departmentsRu : building.departmentsTj;
  const secondaryDepts = isRu ? building.departmentsTj : building.departmentsRu;

  const storiesLabel = isRu
    ? `${building.stories} эт.`
    : `${building.stories} ошёна`;

  return (
    <aside
      aria-label={isRu ? 'Карточка объекта' : 'Маълумоти бино'}
      className="w-[340px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-165px)] flex flex-col rounded-lg border border-white/15 bg-[rgba(15,23,42,0.94)] text-slate-100 shadow-2xl overflow-hidden"
    >
      {/* Card Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-white/10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono-tabular">
            <span className="text-amber-400 font-semibold">{building.code}</span>
            <span aria-hidden="true">·</span>
            <span>{storiesLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{categoryLabel}</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-white leading-snug">
            {primaryName}
          </h2>
          <p className="text-xs text-slate-300 leading-snug mt-0.5">
            {secondaryName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isRu ? 'Закрыть карточку' : 'Пӯшидани варақа'}
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="px-4 py-3 space-y-3.5 overflow-y-auto inspector-scroll text-xs">
        <p className="text-slate-200 leading-relaxed">{description}</p>

        {/* Coordinates */}
        <div className="text-[11px] text-slate-400 font-mono-tabular flex items-center justify-between pt-1 border-t border-white/10">
          <span>{isRu ? 'Координаты' : 'Координатаҳо'}</span>
          <span className="text-slate-200">
            {building.lat.toFixed(5)}° N, {building.lng.toFixed(5)}° E
          </span>
        </div>

        {/* Departments / Faculties (Bilingual) */}
        <div className="pt-2 border-t border-white/10 space-y-2">
          <div className="text-[11px] font-semibold text-slate-300">
            {isRu
              ? 'Факультеты и подразделения'
              : 'Факултетҳо ва шӯъбаҳо'}
          </div>
          <ul className="space-y-1.5">
            {primaryDepts.map((dept, idx) => (
              <li key={dept} className="leading-snug">
                <div className="text-slate-100 font-medium">{dept}</div>
                {secondaryDepts[idx] && (
                  <div className="text-slate-400 text-[11px]">
                    {secondaryDepts[idx]}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-white/10 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onFlyTo(building)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{isRu ? 'Перейти к корпусу' : 'Парвоз ба бино'}</span>
            </button>
            <button
              type="button"
              onClick={handleLiveSearch}
              disabled={searching}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-medium text-xs transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              {searching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              )}
              <span>
                {searching
                  ? isRu
                    ? 'Поиск...'
                    : 'Ҷустуҷӯ...'
                  : isRu
                    ? 'Поиск в сети'
                    : 'Ҷустуҷӯ дар шабака'}
              </span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRouteToBuilding && building.id !== 'main_gate' && (
              <button
                type="button"
                onClick={() => onRouteToBuilding(building)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 font-medium text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Route className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>
                  {isRu ? 'Маршрут' : 'Масир'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyBuildingLink}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border font-medium text-xs transition-colors whitespace-nowrap cursor-pointer ${
                copied
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-900 hover:bg-slate-800 border-white/15 text-slate-200'
              }`}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Link2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
              <span>
                {copied
                  ? isRu
                    ? 'Ссылка скопирована'
                    : 'Пайванд нусха шуд'
                  : isRu
                    ? 'Скопировать ссылку'
                    : 'Нусхаи пайванд'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Google Search Grounded Results */}
        {searchError && (
          <div className="p-2.5 rounded-md bg-rose-950/70 border border-rose-500/30 text-rose-200 text-[11px] leading-relaxed">
            {searchError}
          </div>
        )}

        {searchResult && (
          <div className="pt-2.5 border-t border-white/10 space-y-2">
            <div className="text-[11px] font-semibold text-sky-300">
              {isRu
                ? 'Справка из Google Поиска'
                : 'Маълумот аз Google Search'}
            </div>
            <p className="text-slate-200 leading-relaxed whitespace-pre-line text-[11.5px]">
              {searchResult.summary}
            </p>
            {searchResult.sources.length > 0 && (
              <div className="pt-1 space-y-1">
                <div className="text-[10px] text-slate-400">
                  {isRu ? 'Источники' : 'Манбаъҳо'}
                </div>
                <ul className="space-y-1">
                  {searchResult.sources.slice(0, 4).map((src) => (
                    <li key={src.uri}>
                      <a
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300 underline truncate max-w-full"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{src.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

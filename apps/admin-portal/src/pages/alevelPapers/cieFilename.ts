/** CIE IAL 真题文件名解析：9231_w24_qp_11.pdf / 9231_s21_ms_32.pdf */

export type CieKind = 'qp' | 'ms';

export type CieParsed = {
  syllabus: string;
  season: 'summer' | 'winter';
  year: string;
  kind: CieKind;
  paperCode: string;
  examCode: string;
  fileName: string;
};

const CIE_NAME =
  /^(?<syllabus>\d{4})_(?<season>[sSwW])(?<yy>\d{2})_(?<kind>qp|ms)_(?<paper>\d{1,2})\.pdf$/i;

export function parseCieFilename(filename: string): CieParsed | null {
  const base = filename.replace(/^.*[/\\]/, '').trim();
  const m = CIE_NAME.exec(base);
  if (!m?.groups) return null;
  const seasonCh = m.groups.season.toLowerCase();
  const season = seasonCh === 'w' ? 'winter' : 'summer';
  const yy = Number(m.groups.yy);
  const year = String(2000 + yy);
  const kind = m.groups.kind.toLowerCase() as CieKind;
  const paperCode = m.groups.paper;
  const syllabus = m.groups.syllabus;
  const examCode = `${syllabus}_${seasonCh}${m.groups.yy}_${paperCode}`;
  return {
    syllabus,
    season,
    year,
    kind,
    paperCode,
    examCode,
    fileName: base,
  };
}

export function cieDefaultTitle(p: Pick<CieParsed, 'syllabus' | 'year' | 'season' | 'paperCode'>) {
  const seasonLabel = p.season === 'winter' ? 'Winter' : 'Summer';
  return `CIE ${p.syllabus} · ${p.year} ${seasonLabel} · Paper ${p.paperCode}`;
}

export function cieGroupKey(p: Pick<CieParsed, 'syllabus' | 'year' | 'season' | 'paperCode'>) {
  return `${p.syllabus}|${p.year}|${p.season}|${p.paperCode}`;
}

export type CiePairDraft = {
  key: string;
  examCode: string;
  title: string;
  year: string;
  season: 'summer' | 'winter';
  paperNumber: string;
  syllabus: string;
  qpFile?: File;
  msFile?: File;
  qpFileName?: string;
  msFileName?: string;
  selected: boolean;
  warnings: string[];
};

/** 将多选的 PDF 按 CIE 命名配对成「一套卷」 */
export function groupCieFiles(files: File[]): { pairs: CiePairDraft[]; ignored: string[] } {
  const map = new Map<string, CiePairDraft>();
  const ignored: string[] = [];

  for (const file of files) {
    const parsed = parseCieFilename(file.name);
    if (!parsed) {
      ignored.push(file.name);
      continue;
    }
    const key = cieGroupKey(parsed);
    let draft = map.get(key);
    if (!draft) {
      draft = {
        key,
        examCode: parsed.examCode,
        title: cieDefaultTitle(parsed),
        year: parsed.year,
        season: parsed.season,
        paperNumber: parsed.paperCode,
        syllabus: parsed.syllabus,
        selected: true,
        warnings: [],
      };
      map.set(key, draft);
    }
    if (parsed.kind === 'qp') {
      draft.qpFile = file;
      draft.qpFileName = parsed.fileName;
    } else {
      draft.msFile = file;
      draft.msFileName = parsed.fileName;
    }
  }

  const pairs = Array.from(map.values())
    .map((p) => {
      const warnings: string[] = [];
      if (!p.qpFile) warnings.push('缺少 QP');
      if (!p.msFile) warnings.push('缺少 MS');
      return {
        ...p,
        warnings,
        selected: Boolean(p.qpFile),
      };
    })
    .sort((a, b) => a.paperNumber.localeCompare(b.paperNumber, undefined, { numeric: true }));

  return { pairs, ignored };
}

/* 마취 시뮬레이터 베타 1.1 — Chapter 1 (마취 전 검사) 케이스 데이터 · 혈액검사 엔진 · AI/오프라인 보호자 응답 */
(function () {
  const rd = (v, d = 1) => {
    const p = Math.pow(10, d);
    return Math.round(Number(v) * p) / p;
  };
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v)));

  const REF = {
    dog: {
      pH: [7.35, 7.45], pCO2: [35, 45], pO2: [35, 50], Na: [142, 152], K: [3.8, 5.2], Cl: [108, 118], iCa: [1.15, 1.38], Hct: [37, 55],
      pHT: [7.35, 7.45], pCO2T: [35, 45], pO2T: [35, 50], ctCO2: [20, 27], cHCO3: [19, 26], cHCO3std: [19, 26], BEecf: [-4, 4], BEB: [-4, 4], ctHb: [12, 18], iCa74: [1.15, 1.38], pO2Aa: [0, 75], sO2: [65, 85], AGK: [12, 24],
      RBC: [5.5, 8.5], HGB: [12.0, 18.0], HCT: [37, 55], MCV: [60, 77], MCH: [19.5, 24.5], MCHC: [32, 36], RDW: [12, 16], RETIC: [10, 110], ReticHGB: [22.3, 29.6],
      WBC: [5.5, 16.9], Neu: [2.0, 12.0], Lym: [0.5, 4.9], Mono: [0.3, 2.0], Eos: [0.1, 1.49], Baso: [0.0, 0.1],
      PLT: [175, 500], MPV: [8.7, 13.2], PCT: [0.14, 0.46],
      ALP: [20, 150], ALT: [10, 100], AST: [15, 55], GGT: [0, 11], BUN: [7, 27], Crea: [0.5, 1.6], Phos: [2.5, 6.8], Ca: [8.6, 11.8],
      TG: [25, 150], Tchol: [110, 320], Glu: [70, 125], TP: [5.2, 8.2], ALB: [2.5, 4.0], Glob: [2.5, 4.5], Mg: [1.6, 2.5],
      CRP: [0, 10], cPL: [0, 200], proBNP: [0, 900], T4: [1.0, 4.0], Cortisol: [1.0, 6.0], SDMA: [0, 14]
    },
    cat: {
      pH: [7.31, 7.42], pCO2: [32, 42], pO2: [35, 50], Na: [147, 156], K: [3.6, 5.2], Cl: [115, 126], iCa: [1.12, 1.35], Hct: [30, 45],
      pHT: [7.31, 7.42], pCO2T: [32, 42], pO2T: [35, 50], ctCO2: [17, 24], cHCO3: [16, 23], cHCO3std: [16, 23], BEecf: [-5, 2], BEB: [-5, 2], ctHb: [9.5, 15.5], iCa74: [1.12, 1.35], pO2Aa: [0, 75], sO2: [65, 85], AGK: [13, 27],
      RBC: [6.5, 11.5], HGB: [9.5, 15.5], HCT: [30, 45], MCV: [39, 55], MCH: [13, 17], MCHC: [31, 35], RDW: [14, 18], RETIC: [3, 50], ReticHGB: [13.2, 20.8],
      WBC: [5.5, 19.5], Neu: [2.5, 12.5], Lym: [1.5, 7.0], Mono: [0.0, 0.85], Eos: [0.1, 1.5], Baso: [0.0, 0.1],
      PLT: [155, 640], MPV: [11.4, 21.6], PCT: [0.15, 0.55],
      ALP: [14, 111], ALT: [12, 115], AST: [15, 50], GGT: [0, 4], BUN: [16, 36], Crea: [0.8, 2.0], Phos: [3.1, 7.5], Ca: [8.2, 11.2],
      TG: [20, 120], Tchol: [75, 220], Glu: [70, 150], TP: [5.7, 8.9], ALB: [2.3, 3.9], Glob: [2.8, 5.1], Mg: [1.8, 2.6],
      SAA: [0, 5], fPL: [0, 3.5], proBNP: [0, 100], T4: [0.8, 4.7], Cortisol: [0.5, 5.0], SDMA: [0, 14]
    }
  };

  function computeVBG13(m, bt = 38.2) {
    const pH = m.pH, pCO2 = m.pCO2, pO2 = m.pO2;
    const pHT = rd(pH - 0.0147 * (bt - 37.0), 3);
    const pCO2T = rd(pCO2 * Math.pow(10, 0.019 * (bt - 37.0)), 1);
    const pO2T = rd(pO2 * Math.pow(10, 0.025 * (bt - 37.0)), 1);
    const cHCO3 = rd(0.0307 * pCO2 * Math.pow(10, pH - 6.1), 1);
    const ctCO2 = rd(cHCO3 + 0.0307 * pCO2, 1);
    const cHCO3std = rd(cHCO3 + 0.25 * (40 - pCO2) * 0.4, 1);
    const ctHb = rd(m.Hct / 3.0, 1);
    const BEecf = rd((cHCO3 - 24.8) + 16.2 * (pH - 7.4), 1);
    const BEB = rd((1 - 0.014 * ctHb) * ((cHCO3 - 24.8) + (1.43 * ctHb + 7.7) * (pH - 7.4)), 1);
    const iCa74 = rd(m.iCa * (1 - 0.53 * (7.4 - pH)), 2);
    const pO2Aa = rd(Math.max(2.0, (150 - pCO2 / 0.8) - pO2), 1);
    const p50 = 28 * Math.pow(10, 0.48 * (7.4 - pH));
    const sO2 = rd(cl((Math.pow(pO2, 2.7) / (Math.pow(pO2, 2.7) + Math.pow(p50, 2.7))) * 100, 25, 99), 1);
    const AGK = rd((m.Na + m.K) - (m.Cl + cHCO3), 1);
    return { pHT, pCO2T, pO2T, ctCO2, cHCO3, cHCO3std, BEecf, BEB, ctHb, iCa74, pO2Aa, sO2, AGK };
  }

  function buildCBC(sp, ov = {}) {
    const isCat = sp === 'cat';
    const HCT = ov.HCT ?? ov.Hct ?? (isCat ? 38.2 : 45.4);
    const HGB = ov.HGB ?? rd(HCT / 3.02, 1);
    const MCV = ov.MCV ?? (isCat ? 46.5 : 68.4);
    const RBC = ov.RBC ?? rd((HCT * 10) / MCV, 2);
    const MCH = rd((HGB * 10) / Math.max(1, RBC), 1);
    const MCHC = rd((HGB * 100) / Math.max(1, HCT), 1);
    const RDW = ov.RDW ?? (isCat ? 15.8 : 13.8);
    const RETIC = ov.RETIC ?? (isCat ? 24 : 52);
    const ReticHGB = ov.ReticHGB ?? (isCat ? 16.5 : 25.8);
    const WBC = ov.WBC ?? (isCat ? 10.4 : 9.8);
    const neuP = ov.neuP ?? (isCat ? 62 : 68);
    const lymP = ov.lymP ?? (isCat ? 28 : 22);
    const monoP = ov.monoP ?? 5.5;
    const eosP = ov.eosP ?? 4.0;
    const basoP = rd(Math.max(0.1, 100 - neuP - lymP - monoP - eosP), 1);
    const PLT = ov.PLT ?? (isCat ? 295 : 280);
    const MPV = ov.MPV ?? (isCat ? 14.5 : 10.4);
    const PCT = rd(cl((PLT * MPV) / 10000, 0.05, 0.8), 2);
    return {
      RBC, HGB, HCT, MCV, MCH, MCHC, RDW, RETIC, ReticHGB,
      WBC,
      Neu: rd(WBC * neuP / 100, 2), neuP,
      Lym: rd(WBC * lymP / 100, 2), lymP,
      Mono: rd(WBC * monoP / 100, 2), monoP,
      Eos: rd(WBC * eosP / 100, 2), eosP,
      Baso: rd(WBC * basoP / 100, 2), basoP,
      PLT, MPV, PCT
    };
  }

  function buildChem(sp, ov = {}) {
    const isCat = sp === 'cat';
    const base = {
      ALP: ov.ALP ?? (isCat ? 48 : 68),
      ALT: ov.ALT ?? (isCat ? 46 : 42),
      AST: ov.AST ?? (isCat ? 28 : 31),
      GGT: ov.GGT ?? (isCat ? 1.5 : 4.2),
      BUN: ov.BUN ?? (isCat ? 23 : 16),
      Crea: ov.Crea ?? (isCat ? 1.3 : 1.0),
      Phos: ov.Phos ?? (isCat ? 4.6 : 4.1),
      Ca: ov.Ca ?? (isCat ? 9.5 : 10.1),
      TG: ov.TG ?? (isCat ? 52 : 68),
      Tchol: ov.Tchol ?? (isCat ? 138 : 198),
      Glu: ov.Glu ?? (isCat ? 108 : 96),
      TP: ov.TP ?? (isCat ? 6.9 : 6.6),
      ALB: ov.ALB ?? (isCat ? 3.2 : 3.3),
      Mg: ov.Mg ?? (isCat ? 2.1 : 2.0),
      proBNP: ov.proBNP ?? (isCat ? 42 : 320),
      T4: ov.T4 ?? (isCat ? 2.1 : 2.2),
      Cortisol: ov.Cortisol ?? (isCat ? 2.4 : 2.8),
      SDMA: ov.SDMA ?? 9
    };
    base.Glob = ov.Glob ?? rd(Math.max(1.2, base.TP - base.ALB), 1);
    if (isCat) {
      base.SAA = ov.SAA ?? 1.8;
      base.fPL = ov.fPL ?? 1.6;
    } else {
      base.CRP = ov.CRP ?? 3.2;
      base.cPL = ov.cPL ?? 65;
    }
    return base;
  }

  function flagOf(sp, key, val) {
    const r = REF[sp] && REF[sp][key];
    if (!r) return '';
    if (val < r[0]) return 'L';
    if (val > r[1]) return 'H';
    return '';
  }

  function buildLabPanel(c) {
    const sp = c.species === 'cat' ? 'cat' : 'dog';
    const isCat = sp === 'cat';
    const L = c.lab || {};
    const vbgM = {
      pH: L.pH ?? (isCat ? 7.36 : 7.39),
      pCO2: L.pCO2 ?? (isCat ? 37 : 40),
      pO2: L.pO2 ?? 42,
      Na: L.Na ?? (isCat ? 151 : 146),
      K: L.K ?? (isCat ? 4.2 : 4.4),
      Cl: L.Cl ?? (isCat ? 120 : 113),
      iCa: L.iCa ?? (isCat ? 1.24 : 1.26),
      Hct: L.Hct ?? L.HCT ?? (isCat ? 38 : 45)
    };
    const vbgC = computeVBG13(vbgM, c.pe ? c.pe.bt : 38.2);
    const cbc = buildCBC(sp, L);
    const chem = buildChem(sp, L);
    return { sp, ref: REF[sp], vbgM, vbgC, cbc, chem, flagOf: (k, v) => flagOf(sp, k, v) };
  }

  /* 11 Fixed Scenarios: Tutorial + 5 Dog Cases + 5 Cat Cases (final_anesthesia_scenarios.md) */
  const FIXED_CASES = {
    tutorial: {
      id: 'tutorial',
      species: 'dog',
      name: '코코',
      breed: '말티즈',
      age: '1Y 8M',
      weight: 3.4,
      sex: 'Female (F)',
      chiefComplaint: '예방적 난소자궁적출술 (OHE)',
      patientTemperament: '얌전',
      ownerPersonality: 'neutral',
      ownerLevel: 3,
      ownerGreeting: '안녕하세요 선생님, 오늘 코코 예방적 중성화 수술 전에 검사 받으러 왔습니다.',
      ownerClue: '예방적 OHE 내원. 사료 6시간 금식 완료 · 물 자유급여. 식욕·활력 매우 양호, 수술·기왕력·알러지 없음. 환자 성향: 얌전.',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '이전 마취 및 수술 이력 없음', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '약물 및 식이 알러지 특이사항 없음', keywords: ['알러지', '과민', '부작용', '두드러기'] },
        { key: 'hx_fast', label: '금식 / 특이사항', text: '사료 6시간 금식 완료 · 물 자유급여, 식욕·활력 매우 양호, 기왕력 없음 (환자 성향: 얌전)', keywords: ['금식', '밥', '물', '먹', '약', '복용', '증상', '특이', '성격', '성향'] }
      ],
      pe: { bt: 38.4, bpSys: 122, bpDia: 76, bpMap: 91, cuff: 2, hr: 112, rr: 24, crt: 1.5, mmc: 'wet - pink', auscHeart: '심음 정상 (심잡음 없음)', auscLung: '정상 폐포음', auscBowel: '정상 복명음', ecg: 'NSR (정상 동리듬)' },
      lab: { pH: 7.40, pCO2: 39, pO2: 43, Na: 146, K: 4.3, Cl: 113, iCa: 1.26, Hct: 44, WBC: 9.2, PLT: 310, ALP: 58, ALT: 36, BUN: 14, Crea: 0.8, Glu: 98, TP: 6.4, ALB: 3.4 },
      labOmitted: ['special'],
      labNote: '특수검사(T4·Cortisol·cPL·proBNP·SDMA) 생략 / 전 항목 정상',
      imaging: {
        thoracic: { vhs: '9.6v', vlas: '1.9v (RLAD 1.4v)', trachea: '5.8 mm (정상 주행 및 내경 유지)', lung: '정상 폐야 (특이 침윤 없음)', extra: '복부·심초음파 생략' },
        abdominal: null,
        ultrasound: null,
        echo: null
      },
      trueAsa: 1,
      trueEmergency: false,
      truePrognosis: 'Good',
      surgeryScenario: {
        durationSec: 90,
        randomEventRange: [1, 1],
        events: [
          { sec: 15, type: 'incision', label: '피부 절개 및 복강 진입' },
          { sec: 45, type: 'pain_tachy', label: '난소 걸이인대 견인 — 통증성 빈맥·혈압 경도 상승' },
          { sec: 75, type: 'hypothermia', label: '복벽·피부 봉합 및 체온 경도 하강' }
        ]
      },
      hospitalization: '당일 퇴원 (각성·자발 보행 확인 후 귀가)',
      aftercare: '귀가 4~6시간 후 소량 음수 → 구토 없으면 1/3량 부드러운 사료 / 경구 진통제 3~5일(청정 수술로 루틴 항생제 생략) + 넥카라 10일 / 10일간 목욕·격한 운동 금지 / 구토·창상 출혈·호흡곤란 시 즉시 내원'
    },

    asymp_dog: {
      id: 'asymp_dog',
      species: 'dog',
      name: '보리',
      breed: '토이 푸들',
      age: '1Y 2M',
      weight: 3.8,
      sex: 'Male (M)',
      chiefComplaint: '정기 거세술(Orchiectomy) 및 상악 잔존 유치 발치',
      patientTemperament: '흥분',
      ownerPersonality: 'optimistic',
      ownerLevel: 4,
      ownerGreeting: '선생님 안녕하세요! 보리 정기 거세술이랑 상악 잔존 유치 발치하러 왔어요. 평소 튼튼해서 문제없겠죠?',
      ownerClue: '건강한 어린 수컷 푸들. 사료 6시간 금식 완료 · 물 자유급여. 식욕·활력 왕성, 수술·기왕력·알러지 없음. 환자 성향: 흥분.',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '없음 (첫 전신마취)', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 약물·음식 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_fast', label: '금식 / 복용약', text: '사료 6시간 금식 완료 · 물 자유급여, 식욕·활력 왕성, 기왕력 없음 (환자 성향: 흥분)', keywords: ['금식', '밥', '물', '먹', '약', '복용', '예방', '특이', '성격', '성향'] }
      ],
      pe: { bt: 38.5, bpSys: 128, bpDia: 80, bpMap: 96, cuff: 2, hr: 124, rr: 26, crt: 1.5, mmc: 'wet - pink', auscHeart: '심음 정상 (심잡음 없음)', auscLung: '정상 폐포음', auscBowel: '정상 복명음', ecg: 'NSR (경도 동성부정맥)' },
      lab: { pH: 7.41, pCO2: 38, pO2: 44, Na: 147, K: 4.4, Cl: 112, iCa: 1.27, Hct: 46, WBC: 8.9, PLT: 295, ALP: 64, ALT: 34, BUN: 15, Crea: 0.9, Glu: 101, TP: 6.5, ALB: 3.5 },
      labOmitted: ['special'],
      labNote: '특수검사 생략 / 전 항목 정상',
      imaging: {
        thoracic: { vhs: '9.8v', vlas: '2.0v (RLAD 1.5v)', trachea: '6.2 mm (정상 주행 및 내경 유지)', lung: '정상 폐야 (침윤 및 종괴 없음)', extra: '특이사항 없음' },
        abdominal: null,
        ultrasound: null,
        echo: null
      },
      trueAsa: 1,
      trueEmergency: false,
      truePrognosis: 'Good',
      surgeryScenario: {
        durationSec: 90,
        randomEventRange: [1, 2],
        events: [
          { sec: 12, type: 'incision', label: '음낭 전방 피부 절개' },
          { sec: 32, type: 'vagal_brady', label: '정삭 견인 — 일시적 미주신경 서맥 또는 통증 반응' },
          { sec: 56, type: 'pain_tachy', label: '상악 잔존 유치 발치 — 구강 자극 빈맥' },
          { sec: 78, type: 'hypothermia', label: '봉합 및 소형견 체온 하강' }
        ]
      },
      hospitalization: '당일 퇴원',
      aftercare: '당일 저녁 소량 음수 후 불린 사료 급여(발치 부위 보호) / 진통제 3~5일(구강 염증 소견 시 항생제 선별 처방) + 넥카라 7~10일 / 딱딱한 간식·격한 산책 제한 / 출혈·과도한 핥기·구토 시 내원'
    },

    mild_dog: {
      id: 'mild_dog',
      species: 'dog',
      name: '뭉치',
      breed: '프렌치 불독',
      age: '3Y 6M',
      weight: 11.2,
      sex: 'Castrated male (CM)',
      chiefComplaint: '좌측 슬개골 내측 탈구(MPL 2기) 교정술 (활차구 성형 + 경골조면 이식)',
      patientTemperament: '흥분',
      ownerPersonality: 'anxious',
      ownerLevel: 3,
      ownerGreeting: '선생님, 뭉치 왼쪽 슬개골 수술하러 왔는데 단두종이라 마취할 때 숨쉬기 힘들어할까 봐 너무 걱정돼요.',
      ownerClue: '프렌치 불독(단두종·Barrel chest). 사료 6시간 금식 완료 · 물 자유급여. 평소 코골이·흥분 시 거친 상부기도음(경도 BOAS). 중성화 이력 1회(특이사항 없음). 식이 아토피 경도. 환자 성향: 흥분.',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '중성화 수술 이력 1회 (특이사항 없음)', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '식이 아토피 경도 (약물 알러지 없음)', keywords: ['알러지', '과민', '부작용', '아토피', '피부'] },
        { key: 'hx_med', label: '기왕력 / 기도 특성', text: '평소 코골이·흥분 시 거친 상부기도음(경도 BOAS), 식욕·활력 양호', keywords: ['코골이', '호흡', '기도', '단두', '병력', '질환', '증상'] },
        { key: 'hx_fast', label: '금식 / 성향', text: '사료 6시간 금식 완료 · 물 자유급여 (환자 성향: 흥분)', keywords: ['금식', '밥', '물', '먹', '성격', '성향'] }
      ],
      pe: { bt: 38.6, bpSys: 132, bpDia: 82, bpMap: 99, cuff: 3, hr: 116, rr: 32, crt: 1.5, mmc: 'wet - pink', auscHeart: '심음 정상 (심잡음 없음)', auscLung: '상부기도 협착음(Stertor) 전도', auscBowel: '정상 복명음', ecg: 'NSR (호흡성 동성부정맥 뚜렷)' },
      lab: { pH: 7.38, pCO2: 47, pO2: 40, Na: 147, K: 4.3, Cl: 112, iCa: 1.25, Hct: 56, HCT: 56, WBC: 10.6, PLT: 285, ALP: 76, ALT: 48, BUN: 17, Crea: 1.0, Glu: 102, TP: 6.7, ALB: 3.4 },
      labOmitted: ['T4', 'Cortisol'],
      labNote: '특수검사 중 T4·Cortisol 생략 / 단두종 만성 경도 상부기도 저항 보상(pCO₂↑, cHCO₃⁻↑, HCT↑)',
      imaging: {
        thoracic: { vhs: '11.4v (Barrel chest · 품종 정상 상한)', vlas: '2.1v', trachea: '협소 (TD/TI 0.14 · 저형성 기관)', lung: '정상 폐야 (폐수종·침윤 없음)', extra: '단두종·Barrel chest 특성으로 삽관 튜브 사이즈 한 단계 하향 및 발관 후 기도 폐색 주의' },
        abdominal: null,
        ultrasound: null,
        echo: null
      },
      trueAsa: 2,
      trueEmergency: false,
      truePrognosis: 'Good',
      surgeryScenario: {
        durationSec: 90,
        randomEventRange: [1, 2],
        events: [
          { sec: 14, type: 'hypercapnia', label: '슬관절 절개 및 단두종 자발환기 저하 — ETCO₂↑' },
          { sec: 36, type: 'pain_tachy', label: '활차구 절골 — 강한 골막 통증 빈맥' },
          { sec: 60, type: 'hypotension', label: '경골조면 고정 — 일시적 혈압 변동' },
          { sec: 80, type: 'ett_kink', label: '관절낭 봉합 및 기도 분비물 증가' }
        ]
      },
      hospitalization: '1일 입원 (정형외과 통증 관리 및 단두종 발관 후 기도 모니터링)',
      aftercare: '퇴원 당일 소량 음수·사료 / 경구 진통제·항생제 7~10일 + 넥카라 2주 / 4주간 케이지 안정·점프·계단 금지 / 호흡곤란·청색증·창상 부종·파행 악화 시 즉시 내원'
    },

    geriatric_dog: {
      id: 'geriatric_dog',
      species: 'dog',
      name: '초코',
      breed: '말티즈',
      age: '12Y 4M',
      weight: 4.1,
      sex: 'Female spayed (FS)',
      chiefComplaint: '우측 제4~5 유선종양(MGT, 직경 2.5 cm) 부분 유선절제술',
      patientTemperament: '불안',
      ownerPersonality: 'anxious',
      ownerLevel: 5,
      ownerGreeting: '선생님, 초코가 MMVD Stage B2로 Pimobendan 복용 중인데 유선종양 수술 마취 시 수액 과부하나 혈압 저하가 괜찮을까요?',
      ownerClue: '12세 노령 말티즈. 사료 6시간 금식 완료 · 물 자유급여. 식욕 양호, 야간 간헐적 마른기침. 6년 전 중성화. MMVD Stage B2로 Pimobendan 0.25 mg/kg BID 복용 중(당일 아침 정상 투여 완료, 폐수종 이력 없음). 알러지 없음. 환자 성향: 불안.',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '6년 전 중성화 수술 이력', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 약물 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_med', label: '기왕력 / 복용약', text: 'MMVD Stage B2 — Pimobendan 0.25 mg/kg BID 복용 중(마취 당일 정상 유지), 폐수종 이력 없음, 야간 간헐적 마른기침', keywords: ['심장', '기침', '약', '복용', '피모벤단', '질환', '병력', '잡음'] },
        { key: 'hx_fast', label: '금식 / 성향', text: '사료 6시간 금식 완료 · 물 자유급여, 식욕 양호 (환자 성향: 불안)', keywords: ['금식', '밥', '물', '먹', '성격', '성향'] }
      ],
      pe: { bt: 38.2, bpSys: 138, bpDia: 84, bpMap: 102, cuff: 2, hr: 132, rr: 28, crt: 1.5, mmc: 'wet - pink', auscHeart: '좌측 심첨부 수축기 심잡음 Grade 3/6', auscLung: '정상 폐포음 (수포음 없음)', auscBowel: '정상 복명음', ecg: 'NSR (P파 경도 확장)' },
      lab: { pH: 7.39, pCO2: 39, pO2: 41, Na: 146, K: 4.5, Cl: 113, iCa: 1.24, Hct: 42, WBC: 10.2, PLT: 325, ALP: 218, ALT: 68, BUN: 31, Crea: 1.2, Glu: 104, TP: 6.8, ALB: 3.3, proBNP: 1380, SDMA: 12 },
      labOmitted: [],
      labNote: '전 항목 시행 / ALP↑, BUN 경도↑, proBNP↑ (MMVD B2)',
      imaging: {
        thoracic: { vhs: '11.2v (H · 좌심방·좌심실 경도 확장)', vlas: '2.5v (H)', trachea: '5.5 mm (경도 등쪽 거상)', lung: '정상 폐야 (폐수종·폐 전이 결절 없음)', extra: '수술 중 수액 속도 제한(3~5 mL/kg/hr) 권장' },
        abdominal: null,
        ultrasound: '복부 초음파: 간 경도 비대, 전이 소견 없음 | 심장 초음파: LA:Ao 1.68, LVIDDn 1.76, E peak 0.92 m/s, LV wall 정상 (MMVD Stage B2 보상 상태)',
        echo: 'LA:Ao 1.68 · LVIDDn 1.76 · E peak 0.92 m/s · LV wall 정상 (MMVD Stage B2 보상 상태)'
      },
      trueAsa: 3,
      trueEmergency: false,
      truePrognosis: 'Fair',
      surgeryScenario: {
        durationSec: 120,
        randomEventRange: [1, 3],
        events: [
          { sec: 16, type: 'incision', label: '피부·피하 광범위 박리' },
          { sec: 38, type: 'hypotension', label: '유선 혈관 결찰 중 출혈 — MAP 하강' },
          { sec: 62, type: 'hypothermia', label: '노령·소형견 체온 하강 및 MAC 민감도 상승' },
          { sec: 86, type: 'pain_tachy', label: '심부 조직 봉합 — 통증성 빈맥' },
          { sec: 108, type: 'fluid_caution', label: '피부 봉합 — MMVD B2 수액 과부하 주의' }
        ]
      },
      hospitalization: '2일 입원 (수액 속도 제한 관리, 진통 및 심폐 안정 관찰)',
      aftercare: '퇴원 후 기존 심장약(Pimobendan) 즉시 유지 + 경구 진통제 5~7일(감염 소견 시 항생제 선별 처방) + 넥카라 2주 / 소량 분할 식이 / 안정 시 호흡수(SRR) 30회/분 초과·기침 악화·창상 벌어짐 시 즉시 내원'
    },

    severe_dog: {
      id: 'severe_dog',
      species: 'dog',
      name: '해피',
      breed: '시츄',
      age: '10Y 6M',
      weight: 6.4,
      sex: 'Female (F)',
      chiefComplaint: '폐쇄성 자궁축농증(Closed Pyometra) 응급 난소자궁적출술',
      patientTemperament: '얌전(무기력)',
      ownerPersonality: 'urgent',
      ownerLevel: 2,
      ownerGreeting: '선생님 해피가 이틀째 밥도 못 먹고 토하면서 축 처져 있어요! 심장약이랑 신장 사료 먹던 아이인데 바로 수술해야 하나요?',
      ownerClue: '시츄(단두종). 24시간 이상 절식(금식 상태). 2일간 식욕 절폐·구토 3회·다음다뇨·심한 무기력. MMVD Stage B2(MINE score severe — Pimobendan + 예방적 Furosemide 복용 중) + CKD Stage 2(신장 처방식). 알러지 없음. 환자 성향: 얌전(무기력).',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '이전 수술 이력 없음 (미중성화 암컷)', keywords: ['수술', '마취', '이전', '경험', '이력', '중성화'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 약물 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_med', label: '기왕력 / 복용약', text: 'MMVD Stage B2 (MINE score severe: Pimobendan + 예방적 Furosemide 복용 중) + CKD Stage 2 (신장 처방식)', keywords: ['심장', '신장', '약', '복용', '이뇨제', '질환', '병력', '피모벤단'] },
        { key: 'hx_fast', label: '급성 증상 / 금식', text: '24시간 이상 절식, 2일간 식욕 절폐·구토 3회·다음다뇨·심한 무기력 (환자 성향: 얌전/무기력)', keywords: ['금식', '밥', '토', '구토', '물', '음수', '증상', '무기력', '성향'] }
      ],
      pe: { bt: 39.6, bpSys: 94, bpDia: 54, bpMap: 67, cuff: 2, hr: 156, rr: 38, crt: 2.5, mmc: 'dry - congested (탈수 7%)', auscHeart: '좌측 수축기 심잡음 Grade 3/6', auscLung: '거친 상부기도음 (수포음 없음)', auscBowel: '복부 팽만 및 압통 · 복명음 감소', ecg: 'Sinus Tachycardia' },
      lab: { pH: 7.31, pCO2: 33, pO2: 40, Na: 144, K: 3.5, Cl: 112, iCa: 1.18, Hct: 34, HCT: 34, WBC: 34.2, neuP: 84, PLT: 148, ALP: 295, ALT: 74, BUN: 44, Crea: 2.2, Glu: 108, TP: 6.2, ALB: 2.2, CRP: 142, SDMA: 19, proBNP: 1520 },
      labOmitted: [],
      labNote: '전 항목 시행 / 대사성 산증·저칼륨·백혈구 좌방이동·빈혈·혈소판↓·고질소혈증·저알부민·CRP↑·SDMA↑·proBNP↑',
      imaging: {
        thoracic: { vhs: '11.1v (H)', vlas: '2.4v (H)', trachea: '단두종 경도 협소', lung: '폐수종 없음 (거친 상부기도음)', extra: '심장(MINE severe B2)과 패혈성 탈수 균형 수액 필수' },
        abdominal: '복부 X-ray: 후복강 연부조직 관상 구조물 팽만(자궁 종대)',
        ultrasound: '복부 초음파: 직경 4.2 cm 액체 저류 팽만 자궁각(자궁축농증 확진), 소량 복강 유리액, 양측 신장 피질 에코 증가 | 심장 초음파: LA:Ao 1.95, LVIDDn 2.12, E peak 1.45 m/s (MINE severe B2)',
        echo: 'LA:Ao 1.95 · LVIDDn 2.12 · E peak 1.45 m/s (MMVD B2, MINE score severe)'
      },
      trueAsa: 4,
      trueEmergency: true,
      truePrognosis: 'Poor',
      surgeryScenario: {
        durationSec: 120,
        randomEventRange: [2, 3],
        events: [
          { sec: 15, type: 'hypotension', label: '개복 및 패혈성 혈관확장 저혈압 — MAP↓' },
          { sec: 38, type: 'vagal_brady', label: '팽만 자궁각 견인 — 미주신경 서맥 및 복강 감압 저혈압' },
          { sec: 64, type: 'hypotension', label: '자궁동맥 결찰 — 출혈 및 관류 저하' },
          { sec: 88, type: 'hypothermia', label: '복강 세척 — 급격한 저체온' },
          { sec: 110, type: 'hypercapnia', label: '복벽 봉합 — 잔여 대사성 산증·호흡억제' }
        ]
      },
      hospitalization: '3~4일 집중 입원 (항생제 IV, 심장·신장 균형 수액, 혈압·전해질 모니터링)',
      aftercare: '입원 중 과수화 여부, 식욕·신수치(BUN/Crea) 회복 확인 후 퇴원 / 경구 항생제·진통제 10~14일 + 기존 심장약 유지 + 넥카라 2주 / 구토·발열·무기력·호흡수 증가 시 즉시 재내원'
    },

    emerg_dog: {
      id: 'emerg_dog',
      species: 'dog',
      name: '맥스',
      breed: '저먼 셰퍼드',
      age: '8Y 2M',
      weight: 34.5,
      sex: 'Castrated male (CM)',
      chiefComplaint: '급성 위확장염전(GDV) 응급 감압·정복 및 우측 위고정술(Gastropexy)',
      patientTemperament: '불안(허탈)',
      ownerPersonality: 'urgent',
      ownerLevel: 1,
      ownerGreeting: '선생님 제발 살려주세요!! 밥 먹은 지 두 시간 됐는데 배가 풍선처럼 부풀고 헛구역질하다가 쓰러졌어요!',
      ownerClue: '대형견(저먼 셰퍼드). 비금식(식후 2시간 뒤 급성 복부 팽만·비생산적 헛구역질·유연·허탈). 중성화 외 수술·기왕력·알러지 없음. 환자 성향: 불안(허탈).',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '어릴 때 중성화 수술 외 없음', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_fast', label: '급성 증상 / 비금식', text: '비금식(식후 2시간), 급성 복부 팽만·비생산적 헛구역질·유연·허탈로 초응급 내원 (환자 성향: 불안/허탈)', keywords: ['금식', '밥', '먹', '배', '팽만', '헛구역', '허탈', '증상', '성향'] }
      ],
      pe: { bt: 37.4, bpSys: 78, bpDia: 42, bpMap: 54, cuff: 4, hr: 178, rr: 44, crt: 3.0, mmc: 'dry - pale / muddy', auscHeart: '심음 빠르고 약함 (빈맥)', auscLung: '흉강 압박으로 폐음 감소', auscBowel: '복부 고창(북소리) · 복명음 소실', ecg: 'Sinus Tachycardia + 간헐적 단형성 VPC' },
      lab: { pH: 7.24, pCO2: 34, pO2: 36, Na: 147, K: 3.4, Cl: 108, iCa: 1.14, Hct: 58, HCT: 58, WBC: 15.8, PLT: 142, ALP: 112, ALT: 168, BUN: 36, Crea: 1.9, Glu: 168, TP: 6.4, ALB: 3.0 },
      labOmitted: ['special'],
      labNote: '응급 신속 패널 시행 (VBG + 기본 CBC/Chemi · 특수 마커 생략) / 젖산성 대사성 산증·고음이온차·저칼륨·혈액농축·혈소판↓ (POC Lactate↑ 동반)',
      imaging: {
        thoracic: { vhs: '9.0v (소심증 Microcardia · 저혈량)', vlas: '1.8v', trachea: '정상', lung: '후대정맥 허탈 및 횡격막 전방 압박', extra: '저혈량·폐쇄성 쇼크 즉각 소생술 필수' },
        abdominal: '복부 X-ray (Right lateral): 전형적 Double-bubble (Smurf hat) 소견, 유문부 등쪽·앞쪽 전위, 심한 위 가스 팽만',
        ultrasound: null,
        echo: null
      },
      trueAsa: 5,
      trueEmergency: true,
      truePrognosis: 'Grave',
      surgeryScenario: {
        durationSec: 150,
        randomEventRange: [2, 3],
        events: [
          { sec: 16, type: 'hypercapnia', label: '개복·횡격막 압박에 의한 고탄산혈증·저산소' },
          { sec: 40, type: 'hypotension', label: '위 감압 및 염전 정복 — 재관류 저혈압 폭락' },
          { sec: 66, type: 'vpc', label: '심근 허혈 — 다발성 VPC 부정맥' },
          { sec: 92, type: 'hypotension', label: '비장 혈관 점검 및 출혈 — 빈맥·저혈압' },
          { sec: 118, type: 'pain_tachy', label: '우측 위고정술(Gastropexy) — 강한 통증 자극' },
          { sec: 138, type: 'hypothermia', label: '복강 세척 — 저체온 및 대사성 산증' }
        ]
      },
      hospitalization: '5일 이상 ICU 입원 (술후 48~72시간 지속 ECG 부정맥 모니터링 필수)',
      aftercare: '퇴원 후 소량 다회 급여(1일 3~4회), 식전후 2시간 격한 운동 절대 금지 / 위장관 보호제·항생제·진통제 + 넥카라 2주 / 재팽만·헛구역질·실신·잇몸 창백 시 초응급 내원'
    },

    asymp_cat: {
      id: 'asymp_cat',
      species: 'cat',
      name: '치즈',
      breed: '코리안 숏헤어',
      age: '0Y 10M',
      weight: 3.6,
      sex: 'Female (F)',
      chiefComplaint: '예방적 난소자궁적출술 (OHE)',
      patientTemperament: '불안(예민)',
      ownerPersonality: 'optimistic',
      ownerLevel: 2,
      ownerGreeting: '안녕하세요 선생님! 치즈 중성화 수술하러 왔어요. 어리고 건강해서 금방 끝나겠죠?',
      ownerClue: '어린 암컷 코숏. 사료 6시간 금식 완료 · 물 자유급여. 식욕·활력 매우 양호, 수술·기왕력·알러지 없음. 환자 성향: 불안(예민).',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '이전 수술 및 마취 이력 없음', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_fast', label: '금식 / 특이사항', text: '사료 6시간 금식 완료 · 물 자유급여, 식욕·활력 매우 양호, 기왕력 없음 (환자 성향: 불안/예민)', keywords: ['금식', '밥', '물', '먹', '약', '증상', '특이', '성격', '성향'] }
      ],
      pe: { bt: 38.6, bpSys: 134, bpDia: 82, bpMap: 99, cuff: 2, hr: 178, rr: 34, crt: 1.5, mmc: 'wet - pink', auscHeart: '심음 정상 (잡음·분마음 없음)', auscLung: '정상 폐포음', auscBowel: '정상 복명음', ecg: 'NSR' },
      lab: { pH: 7.36, pCO2: 36, pO2: 42, Na: 151, K: 4.1, Cl: 120, iCa: 1.24, Hct: 38, WBC: 9.8, PLT: 310, ALP: 42, ALT: 38, BUN: 22, Crea: 1.2, Glu: 162, TP: 6.7, ALB: 3.2 },
      labOmitted: ['special'],
      labNote: '특수검사 생략 / 고양이 스트레스성 일과성 고혈당(Glu 162) 외 전 항목 정상',
      imaging: {
        thoracic: { vhs: '7.4v', vlas: '1.6v', trachea: '4.6 mm (정상)', lung: '정상 폐야', extra: '특이사항 없음' },
        abdominal: null,
        ultrasound: null,
        echo: null
      },
      trueAsa: 1,
      trueEmergency: false,
      truePrognosis: 'Good',
      surgeryScenario: {
        durationSec: 90,
        randomEventRange: [1, 2],
        events: [
          { sec: 14, type: 'hypercapnia', label: '피부 절개 및 고양이 자발환기 억제 — ETCO₂↑' },
          { sec: 36, type: 'pain_tachy', label: '난소인대 견인 — 통증성 빈맥' },
          { sec: 60, type: 'hypothermia', label: '자궁체부 결찰 — 소형 체구 체온 하강' },
          { sec: 80, type: 'light_depth', label: '봉합 및 얕은 각성 반응' }
        ]
      },
      hospitalization: '당일 퇴원',
      aftercare: '조용하고 따뜻한 공간에서 안정 / 4~6시간 뒤 소량 음수·습식 급여 / 경구 진통제 3~5일(청정 수술로 루틴 항생제 생략) + 넥카라/환묘복 10일 / 24시간 이상 절식·구토·호흡곤란 시 즉시 내원'
    },

    mild_cat: {
      id: 'mild_cat',
      species: 'cat',
      name: '루나',
      breed: '브리티시 숏헤어',
      age: '4Y 3M',
      weight: 5.1,
      sex: 'Female spayed (FS)',
      chiefComplaint: '치아흡수병변(FORL) 4개 치아 발치 및 전악 스케일링',
      patientTemperament: '얌전',
      ownerPersonality: 'neutral',
      ownerLevel: 4,
      ownerGreeting: '안녕하세요 선생님, 루나가 건사료 씹을 때 아파하고 침을 흘려서 치아흡수병변 발치랑 스케일링 예약했습니다. 브리티시 숏헤어라 심장 선별검사도 같이 부탁드립니다.',
      ownerClue: '브리티시 숏헤어(품종 HCM 선별 대상). 사료 6시간 금식 완료 · 물 자유급여. 건사료 저작 시 통증·침흘림, 습식 식욕 양호. 중성화 1회, 경도 비만(BCS 6/9). 알러지 없음. 환자 성향: 얌전.',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '중성화 수술 이력 1회 (특이사항 없음)', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_med', label: '기왕력 / 증상', text: '경도 비만(BCS 6/9), 건사료 저작 시 통증·침흘림, 습식 식욕 양호', keywords: ['치아', '침', '비만', '체중', '증상', '질환', '병력'] },
        { key: 'hx_fast', label: '금식 / 성향', text: '사료 6시간 금식 완료 · 물 자유급여 (환자 성향: 얌전)', keywords: ['금식', '밥', '물', '먹', '성격', '성향'] }
      ],
      pe: { bt: 38.4, bpSys: 132, bpDia: 80, bpMap: 97, cuff: 2, hr: 168, rr: 30, crt: 1.5, mmc: 'wet - pink', auscHeart: '심음 정상 (잡음·분마음 없음)', auscLung: '정상 폐포음', auscBowel: '정상 복명음', ecg: 'NSR' },
      lab: { pH: 7.36, pCO2: 37, pO2: 42, Na: 151, K: 4.2, Cl: 120, iCa: 1.24, Hct: 39, WBC: 20.4, PLT: 305, ALP: 44, ALT: 48, BUN: 24, Crea: 1.3, Glu: 126, TP: 7.1, ALB: 3.3, SAA: 9.2, proBNP: 58 },
      labOmitted: ['T4', 'Cortisol'],
      labNote: 'T4·Cortisol 생략 / 구강 염증(WBC 20.4↑, SAA 9.2↑), proBNP 58 정상',
      imaging: {
        thoracic: { vhs: '7.8v', vlas: '1.7v', trachea: '4.8 mm (정상)', lung: '정상 폐야', extra: '특이사항 없음' },
        abdominal: null,
        ultrasound: '심장 초음파 (품종 선별): LA:Ao 1.28, LV wall (IVSd/LVPWd) 4.8 mm (정상), E peak 0.75 m/s — HCM 배제',
        echo: 'LA:Ao 1.28 · LV wall 4.8 mm (정상) · E peak 0.75 m/s (HCM 배제)'
      },
      trueAsa: 2,
      trueEmergency: false,
      truePrognosis: 'Good',
      surgeryScenario: {
        durationSec: 90,
        randomEventRange: [1, 2],
        events: [
          { sec: 15, type: 'hypothermia', label: '스케일링 세척수 냉각 — 체온 하강' },
          { sec: 38, type: 'pain_tachy', label: '하악 치아 발치 — 강한 삼차신경 통증 빈맥' },
          { sec: 62, type: 'ett_kink', label: '구강 조작 중 기관튜브 압박·경도 저환기' },
          { sec: 80, type: 'bleeding', label: '치은 봉합 및 지혈' }
        ]
      },
      hospitalization: '당일 퇴원',
      aftercare: '1주일간 부드러운 습식 사료만 급여(건사료 금지) / 항생제·진통제 5~7일 + 넥카라 / 구강 출혈 지속·심한 침흘림·24시간 절식 시 재내원'
    },

    geriatric_cat: {
      id: 'geriatric_cat',
      species: 'cat',
      name: '나비',
      breed: '페르시안',
      age: '13Y 2M',
      weight: 3.5,
      sex: 'Castrated male (CM)',
      chiefComplaint: '만성 치은구내염(FCGS) 전발치술',
      patientTemperament: '공격성(스트레스 민감)',
      ownerPersonality: 'anxious',
      ownerLevel: 5,
      ownerGreeting: '선생님, 나비가 CKD Stage 2로 Telmisartan 복용 중이라 오늘 아침 약은 지시대로 보류하고 왔어요. 나이가 많고 예민한데 신장 수치가 안 나빠지게 잘 부탁드립니다.',
      ownerClue: '13세 노령 페르시안(단두종). 사료 6시간 금식 완료 · 물 자유급여. 구강 통증으로 식욕 저하·6개월간 0.5 kg 감소. CKD Stage 2(신장 처방식 · Telmisartan 복용 중, 마취 당일 아침 보류 완료), 경도 좌심실 비대 추적 중. 알러지 없음. 환자 성향: 공격성(스트레스 민감).',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '어릴 때 중성화 수술 이력', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 약물 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_med', label: '기왕력 / 복용약', text: 'CKD Stage 2 (신장 처방식 · Telmisartan 복용 중 — 마취 당일 아침 보류 완료), 경도 좌심실 비대 추적 중', keywords: ['신장', 'CKD', '혈압', '약', '복용', '텔미사르탄', '심장', '질환', '병력'] },
        { key: 'hx_fast', label: '금식 / 증상 / 성향', text: '사료 6시간 금식 완료 · 물 자유급여, 구강 통증·6개월간 0.5 kg 체중 감소 (환자 성향: 공격성/스트레스 민감)', keywords: ['금식', '밥', '물', '체중', '구내염', '성격', '성향', '공격'] }
      ],
      pe: { bt: 38.0, bpSys: 158, bpDia: 96, bpMap: 117, cuff: 2, hr: 184, rr: 36, crt: 1.5, mmc: 'slightly dry - pink', auscHeart: '흉골연 수축기 심잡음 Grade 2/6', auscLung: '정상 폐포음 (상부기도 콧소리)', auscBowel: '정상 복명음', ecg: 'NSR' },
      lab: { pH: 7.34, pCO2: 36, pO2: 41, Na: 151, K: 4.3, Cl: 121, iCa: 1.22, Hct: 28.5, HCT: 28.5, WBC: 21.8, PLT: 275, ALP: 48, ALT: 52, BUN: 44, Crea: 2.4, Phos: 5.4, Glu: 132, TP: 9.2, ALB: 3.4, Glob: 5.8, SDMA: 18, SAA: 16.5, proBNP: 165, T4: 2.4 },
      labOmitted: [],
      labNote: '전 항목 시행 / 경도 비재생성 빈혈·구강염증·CKD 2기(BUN/Crea/SDMA↑)·고글로불린·proBNP 경도↑',
      imaging: {
        thoracic: { vhs: '7.9v', vlas: '1.8v', trachea: '단두종 경도 협소', lung: '정상 폐야 (폐수종 없음)', extra: '신장 관류 유지(MAP ≥ 65) 및 저체온 예방 필수' },
        abdominal: null,
        ultrasound: '심장 초음파: LA:Ao 1.38, LV wall (IVSd/LVPWd) 5.8 mm (경계성 비대), E peak 0.78 m/s | 복부 초음파: 양측 신장 크기 경도 감소, 피질-수질 경계 불명확 (CKD 2기)',
        echo: 'LA:Ao 1.38 · LV wall 5.8 mm (경계성 비대) · E peak 0.78 m/s'
      },
      trueAsa: 3,
      trueEmergency: false,
      truePrognosis: 'Guarded',
      surgeryScenario: {
        durationSec: 120,
        randomEventRange: [1, 3],
        events: [
          { sec: 16, type: 'hypotension', label: '전발치 시작 — 신장 관류 위협하는 마취 유발 저혈압 MAP↓' },
          { sec: 40, type: 'pain_tachy', label: '구치부 발치 — 강한 구강 통증 빈맥' },
          { sec: 64, type: 'hypothermia', label: '세척수·노령 저체중 급격한 저체온' },
          { sec: 88, type: 'hypercapnia', label: '단두종 기도 저항 — ETCO₂ 상승' },
          { sec: 110, type: 'bleeding', label: '전악 치은 봉합 및 출혈 관리' }
        ]
      },
      hospitalization: '2일 입원 (술후 신장 보호 수액, 다중 진통, 자발 섭식 확인)',
      aftercare: '부드러운 신장 처방 습식/유동식 급여 / 신독성 적은 진통제(Opioid/Gabapentin)·항생제 + 퇴원 후 혈압 안정 확인 뒤 기존 Telmisartan 재개 + 넥카라 / 식욕 부진 지속·구토·호흡수 증가 시 즉시 내원'
    },

    severe_cat: {
      id: 'severe_cat',
      species: 'cat',
      name: '까미',
      breed: '러시안 블루',
      age: '9Y 5M',
      weight: 4.3,
      sex: 'Castrated male (CM)',
      chiefComplaint: '선형 이물(실/끈)에 의한 소장 폐색 및 장중첩 의심 응급 개복·장절개술',
      patientTemperament: '불안',
      ownerPersonality: 'indifferent',
      ownerLevel: 1,
      ownerGreeting: '어제부터 계속 토하고 밥을 안 먹길래 데려왔어요. 실 같은 걸 삼킨 것 같긴 한데 꼭 수술까지 해야 하나요?',
      ownerClue: '러시안 블루. 36시간 지속 담즙성 구토·완전 절식(금식 상태)·복부 압통·무기력. 중성화 이력. 1년 전 건강검진에서 잠재적 HCM Stage B1 진단(보호자가 별도 추적검사 없이 방치 중). 알러지 없음. 환자 성향: 불안.',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '어릴 때 중성화 수술 이력', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_med', label: '기왕력', text: '1년 전 건강검진에서 잠재적 HCM Stage B1 진단 (별도 추적검사·투약 없이 방치 중)', keywords: ['심장', 'HCM', '질환', '병력', '검진', '약'] },
        { key: 'hx_fast', label: '급성 증상 / 금식', text: '36시간 지속 담즙성 구토·완전 절식·복부 압통·무기력, 실/끈 섭식 의심 (환자 성향: 불안)', keywords: ['구토', '토', '실', '끈', '이물', '금식', '밥', '증상', '성향'] }
      ],
      pe: { bt: 37.6, bpSys: 92, bpDia: 54, bpMap: 67, cuff: 2, hr: 208, rr: 40, crt: 2.5, mmc: 'dry - pale pink (탈수 7%)', auscHeart: '간헐적 분마음(Gallop sound) 의심 · 빈맥', auscLung: '정상 폐포음', auscBowel: '복부 압통 및 장관 뭉침 촉진 · 복명음 감소', ecg: 'Sinus Tachycardia' },
      lab: { pH: 7.47, pCO2: 39, pO2: 40, Na: 148, K: 3.1, Cl: 106, iCa: 1.18, Hct: 49, HCT: 49, WBC: 23.4, PLT: 260, ALP: 56, ALT: 74, BUN: 48, Crea: 2.2, Glu: 178, TP: 7.6, ALB: 2.2, SAA: 42, proBNP: 245 },
      labOmitted: [],
      labNote: '전 항목 시행 / 위액 소실 대사성 알칼리증·저칼륨·저염소·혈액농축·백혈구↑·신전성 고질소혈증·저알부민·SAA↑·proBNP↑',
      imaging: {
        thoracic: { vhs: '8.1v (경도 심비대)', vlas: '1.9v', trachea: '정상', lung: '폐수종 없음', extra: '잠재 HCM으로 수액 과부하 및 빈맥 악화 주의' },
        abdominal: '복부 X-ray: 소장 중앙부 가스 저류 및 주름잡힘(Bunching)',
        ultrasound: '복부 초음파: 소장 주름잡힘(Plication) 및 띠 모양 선형 고에코 이물, 장벽 부종·소량 복수 | 심장 초음파: LA:Ao 1.42, LV wall (IVSd 6.3 mm / LVPWd 6.2 mm — HCM Stage B1), E peak 0.84 m/s',
        echo: 'LA:Ao 1.42 · LV wall IVSd 6.3 / LVPWd 6.2 mm (HCM Stage B1) · E peak 0.84 m/s'
      },
      trueAsa: 4,
      trueEmergency: true,
      truePrognosis: 'Poor',
      surgeryScenario: {
        durationSec: 120,
        randomEventRange: [2, 3],
        events: [
          { sec: 15, type: 'hypotension', label: '개복 및 탈수·혈관확장 저혈압 — HCM 수액 과부하 주의' },
          { sec: 38, type: 'vagal_brady', label: '장간막 견인 — 심한 미주신경 서맥·저혈압' },
          { sec: 64, type: 'pain_tachy', label: '다발성 장절개·이물 제거 — 통증성 빈맥 (HCM 심박출량 악화 위험)' },
          { sec: 90, type: 'hypothermia', label: '장 봉합·복강 세척 저체온' },
          { sec: 110, type: 'hypercapnia', label: '복벽 봉합 — 저환기 교정' }
        ]
      },
      hospitalization: '3~4일 집중 입원 (전해질·K⁺ 보충, 제한적 수액·진통, 장운동 및 복막염 감시)',
      aftercare: '퇴원 후 소량 소화기 처방 습식 분할 급여 / 항생제·진통제·위장관 보호제 + 넥카라 2주 / 실·끈 등 이물 환경 완전 차단 / 구토 재발·발열·호흡곤란·복부 팽만 시 초응급 내원'
    },

    emerg_cat: {
      id: 'emerg_cat',
      species: 'cat',
      name: '모찌',
      breed: '스코티시 폴드',
      age: '5Y 8M',
      weight: 4.4,
      sex: 'Female spayed (FS)',
      chiefComplaint: '고층 추락(High-rise syndrome)에 의한 외상성 횡격막 탈장(Diaphragmatic Hernia) 및 비장 열상 혈복강 응급 복원·지혈술',
      patientTemperament: '불안(쇼크·호흡곤란)',
      ownerPersonality: 'urgent',
      ownerLevel: 3,
      ownerGreeting: '선생님 모찌가 1시간 전에 5층 베란다에서 떨어졌어요!! 입 벌리고 숨을 너무 힘들게 쉬고 일어나질 못해요!',
      ownerClue: '스코티시 폴드. 비금식(3시간 전 사료 섭취). 1시간 전 5층 추락 후 심한 호흡곤란·개구호흡·기립 불가 초응급 내원. 중성화 이력, 기왕력·알러지 없음. 환자 성향: 불안(쇼크·호흡곤란).',
      history: [
        { key: 'hx_surg', label: '수술 이력', text: '어릴 때 중성화 수술 이력', keywords: ['수술', '마취', '이전', '경험', '이력'] },
        { key: 'hx_allergy', label: '알러지', text: '알려진 약물 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
        { key: 'hx_fast', label: '외상 경위 / 비금식', text: '비금식(3시간 전 사료 섭취), 1시간 전 5층 베란다 추락 후 심한 호흡곤란·개구호흡·기립 불가 (환자 성향: 불안/쇼크)', keywords: ['추락', '낙상', '호흡', '개구', '금식', '밥', '먹', '증상', '성향'] }
      ],
      pe: { bt: 36.8, bpSys: 74, bpDia: 40, bpMap: 51, cuff: 2, hr: 216, rr: 56, crt: 3.0, mmc: 'dry - pale / cyanotic', auscHeart: '심음 우측 편위 및 감약 (빈맥)', auscLung: '좌측 흉강 폐음 소실 · 장음 청진 (흉복부 역설호흡)', auscBowel: '복부 압통 및 복명음 감소', ecg: 'Sinus Tachycardia + 간헐적 VPC' },
      lab: { pH: 7.22, pCO2: 48, pO2: 31, Na: 149, K: 4.5, Cl: 118, iCa: 1.15, Hct: 24, HCT: 24, RBC: 4.9, HGB: 7.8, WBC: 16.4, PLT: 135, ALP: 64, ALT: 245, AST: 192, BUN: 29, Crea: 1.5, Glu: 215, TP: 5.0, ALB: 2.1 },
      labOmitted: ['special'],
      labNote: '응급 신속 패널 시행 (VBG + 기본 CBC/Chemi · 특수 마커 생략) / 호흡성+대사성 혼합 산증·급성 실혈(HCT 24%, TP/ALB↓)·간 좌상(ALT/AST↑) — 활동성 출혈·쇼크·산증 근거로 수혈 적응증',
      imaging: {
        thoracic: { vhs: '측정 불가 (심장 우측 편위)', vlas: '-', trachea: '우측·등쪽 편위', lung: '좌측 횡격막 윤곽 소실, 흉강 내 위·소장 가스 음영 및 간엽 탈출, 좌측 폐엽 압박 무기폐', extra: '개복 즉시 저압 보호적 IPPV 필수 (재팽창 폐수종 주의)' },
        abdominal: '복부 장기 흉강 내 전위 및 복강 내 액체 음영',
        ultrasound: '복부 FAST 초음파: 비장 피막 열상 및 중등도 혈복강 (자유 액체, PCV 22%)',
        echo: null
      },
      trueAsa: 5,
      trueEmergency: true,
      truePrognosis: 'Grave',
      surgeryScenario: {
        durationSec: 150,
        randomEventRange: [2, 3],
        events: [
          { sec: 14, type: 'hypercapnia', label: '개복·횡격막 결손 개방 시 기흉·자발환기 소실 — 즉시 저압 보호적 IPPV 필수' },
          { sec: 38, type: 'hypotension', label: '비장 열상 활동성 출혈 — 심한 저혈압 MAP < 50' },
          { sec: 64, type: 'hypotension', label: '흉강 내 탈출 장기 복강 정복 — 재팽창 저산소·혈압 급변' },
          { sec: 90, type: 'vpc', label: '횡격막 결손 봉합 — 심근 자극 VPC 출현' },
          { sec: 116, type: 'hypothermia', label: '흉강 음압 회복(흉관 배기) 및 저체온 악화' },
          { sec: 138, type: 'pain_tachy', label: '복벽 봉합 — 통증 및 관류 안정화' }
        ]
      },
      hospitalization: '5일 이상 ICU 입원 (산소실, 흉관 관리, 수혈·진통·혈압·폐 재팽창 부종 감시)',
      aftercare: '퇴원 후 3주간 엄격한 케이지 안정(방묘창 설치·점프 금지) / 진통·항생제 + 넥카라 2주 / 개구호흡·호흡수 35회/분↑·잇몸 창백·무기력 시 초응급 내원'
    }
  };

  /* Fallback pool for 실전 (AI 랜덤 시나리오) when API is offline */
  const PRACTICE_FALLBACK = {
    dog: [
      {
        species: 'dog', difficultyTier: 'geriatric', name: '두부', breed: '포메라니안', age: '10Y 4M', weight: 3.1, sex: 'Female spayed (FS)',
        chiefComplaint: '유선종양(MGT) 부분 절제술',
        patientTemperament: '흥분',
        ownerClue: '6개월 전부터 유선 멍울 커짐. 기관허탈 2기 있어 흥분 시 거위울음 소리 기침. 사료 6시간 금식 완료 · 물 자유급여. 약물 알러지 없음.',
        history: [
          { key: 'hx_surg', label: '수술 이력', text: '3Y 중성화 수술 이력', keywords: ['수술', '마취', '이전', '이력'] },
          { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
          { key: 'hx_med', label: '기왕력 / 복용약', text: '기관허탈 2기 (간헐적 기관지확장제 복용), 유선종양 6개월 경과', keywords: ['기침', '기관', '약', '복용', '병력', '질환', '종양'] },
          { key: 'hx_fast', label: '금식 / 증상 / 성향', text: '사료 6시간 금식 완료 · 물 자유급여 (환자 성향: 흥분)', keywords: ['금식', '밥', '물', '먹', '특이', '성향'] }
        ],
        pe: { bt: 38.3, bpSys: 132, bpDia: 82, bpMap: 99, cuff: 2, hr: 128, rr: 30, crt: 1.8, mmc: 'wet - pink', auscHeart: '좌측 심첨부 수축기 심잡음 Grade 1/6', auscLung: '기관 부위 거친 흡기음 (수포음 없음)', auscBowel: '정상 복명음', ecg: 'NSR' },
        lab: { pH: 7.38, pCO2: 41, pO2: 40, Na: 146, K: 4.4, Cl: 113, iCa: 1.24, Hct: 42, WBC: 11.2, PLT: 330, ALP: 175, ALT: 72, BUN: 22, Crea: 1.1, Glu: 99, TP: 6.8, ALB: 3.2, proBNP: 620, CRP: 12 },
        labOmitted: [],
        labNote: '전 항목 시행 / ALP 경도↑, CRP 경도↑',
        imaging: {
          thoracic: { vhs: '10.4v', vlas: '2.1v (RLAD 1.6v)', trachea: '5.4 mm → 협착부 3.0 mm (흉강 입구부 45% 협착 · 기관허탈 2기)', lung: '폐 전이 결절 없음, 경도 기관지 패턴', extra: '삽관 시 기관 자극 최소화 및 부드러운 각성 필요' },
          abdominal: '간·비장 특이 전이 소견 없음', ultrasound: null, echo: null
        },
        trueAsa: 3, trueEmergency: false, truePrognosis: 'Fair',
        surgeryScenario: {
          durationSec: 120, randomEventRange: [1, 3],
          events: [
            { sec: 16, type: 'incision', label: '피부·피하 박리 시작' },
            { sec: 40, type: 'hypotension', label: '유선 혈관 결찰 중 출혈 — MAP 하강' },
            { sec: 64, type: 'hypothermia', label: '소형 노령견 체온 하강' },
            { sec: 88, type: 'pain_tachy', label: '심부 조직 봉합 — 통증성 빈맥' },
            { sec: 110, type: 'ett_kink', label: '피부 봉합 — 기관허탈 기도 저항 주의' }
          ]
        },
        hospitalization: '1~2일 입원 (진통 및 기관허탈 각성기 호흡 모니터링)',
        aftercare: '퇴원 후 소량 음수·부드러운 식이 / 경구 진통제 5~7일 + 넥카라 2주 / 목줄 대신 하네스 착용, 흥분·기침 유발 환경 피하기 / 호흡곤란·청색증 시 즉시 내원'
      },
      {
        species: 'dog', difficultyTier: 'severe', name: '토리', breed: '코커 스패니얼', age: '11Y 7M', weight: 11.4, sex: 'Female (F)',
        chiefComplaint: '개방성 자궁축농증 응급 난소자궁적출술 (OHE)',
        patientTemperament: '얌전(무기력)',
        ownerClue: '마지막 발정 5주 전. 3일 전부터 다음다뇨·무기력, 어제부터 사료 거부 및 구토 2회. 외음부 농성 분비물. 수술 이력 없음.',
        history: [
          { key: 'hx_surg', label: '수술 이력', text: '없음 (미중성화 암컷)', keywords: ['수술', '마취', '이전', '이력'] },
          { key: 'hx_allergy', label: '알러지', text: '특이 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
          { key: 'hx_med', label: '기왕력 / 증상', text: '발정 5주 후 농성 질분비물, 다음다뇨, 무기력, 구토 2회', keywords: ['발정', '분비물', '자궁', '구토', '물', '증상', '병력', '약'] },
          { key: 'hx_fast', label: '금식 / 성향', text: '24시간 자발적 절식 (환자 성향: 얌전/무기력)', keywords: ['금식', '밥', '먹', '특이', '성향'] }
        ],
        pe: { bt: 39.6, bpSys: 96, bpDia: 58, bpMap: 71, cuff: 4, hr: 148, rr: 36, crt: 2.5, mmc: 'dry - dark red (injected)', auscHeart: '빈맥 (심잡음 없음)', auscLung: '빠른 폐포음 (수포음 없음)', auscBowel: '복명음 감소 (중후복부 팽만)', ecg: 'Sinus Tachycardia' },
        lab: { pH: 7.28, pCO2: 33, pO2: 39, Na: 140, K: 3.7, Cl: 106, iCa: 1.15, Hct: 35, HCT: 35, WBC: 31.4, neuP: 86, lymP: 6, PLT: 192, ALP: 265, ALT: 74, BUN: 38, Crea: 1.9, Glu: 82, TP: 7.6, ALB: 2.4, CRP: 145 },
        labOmitted: [],
        labNote: '전 항목 시행 / 대사성 산증·백혈구 좌방이동·저알부민·고질소혈증·CRP 급상승',
        imaging: {
          thoracic: { vhs: '10.1v', vlas: '2.0v (RLAD 1.5v)', trachea: '10.8 mm (정상 주행 및 내경 유지)', lung: '특이 폐침윤 없음', extra: '특이사항 없음' },
          abdominal: '중후복부 관상 연부조직 음영 현저히 확장(자궁 확장), 장관 등쪽 변위',
          ultrasound: '복부 초음파: 액체 저류로 팽만된 자궁각(직경 3.4 cm), 자궁축농증 확진',
          echo: null
        },
        trueAsa: 4, trueEmergency: true, truePrognosis: 'Poor',
        surgeryScenario: {
          durationSec: 120, randomEventRange: [2, 3],
          events: [
            { sec: 15, type: 'hypotension', label: '개복 및 패혈성 혈관확장 저혈압 — MAP↓' },
            { sec: 38, type: 'vagal_brady', label: '팽만 자궁각 견인 — 미주신경 반사 서맥' },
            { sec: 64, type: 'bleeding', label: '자궁동맥 결찰 — 출혈 및 관류 저하' },
            { sec: 88, type: 'hypothermia', label: '복강 세척 — 급격한 체온 하강' },
            { sec: 110, type: 'hypercapnia', label: '복벽 봉합 — 호흡억제·산증 관리' }
          ]
        },
        hospitalization: '3일 입원 (정맥 항생제, 수액·전해질·신수치 회복 관찰)',
        aftercare: '입원 중 식욕·신수치 회복 확인 후 퇴원 / 경구 항생제·진통제 10~14일 + 넥카라 2주 / 구토·발열·무기력·창상 출혈 시 즉시 재내원'
      }
    ],
    cat: [
      {
        species: 'cat', difficultyTier: 'severe', name: '호두', breed: '아메리칸 숏헤어', age: '4Y 6M', weight: 4.7, sex: 'Castrated male (CM)',
        chiefComplaint: '끈 모양 이물(선형 이물) 섭취 의심 소장 폐색 응급 개복술',
        patientTemperament: '불안',
        ownerClue: '어젯밤 실타래를 씹는 걸 본 뒤 오늘 새벽부터 5회 구토. 물도 마시면 바로 토함. 과거 수술은 중성화만 있음.',
        history: [
          { key: 'hx_surg', label: '수술 이력', text: '1Y 중성화 수술 이력', keywords: ['수술', '마취', '이전', '이력'] },
          { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
          { key: 'hx_med', label: '기왕력 / 증상', text: '실(선형 이물) 섭취 의심, 새벽부터 구토 5회, 복통', keywords: ['이물', '실', '구토', '토', '증상', '병력', '약'] },
          { key: 'hx_fast', label: '금식 / 성향', text: '14시간 이상 섭취 불가(구토 지속) (환자 성향: 불안)', keywords: ['금식', '밥', '먹', '물', '특이', '성향'] }
        ],
        pe: { bt: 38.1, bpSys: 104, bpDia: 64, bpMap: 77, cuff: 2, hr: 194, rr: 34, crt: 2.3, mmc: 'dry - pink', auscHeart: '빈맥 (심잡음 없음)', auscLung: '정상 폐포음', auscBowel: '복명음 항진 후 감소 (복부 촉진 시 통증)', ecg: 'Sinus Tachycardia' },
        lab: { pH: 7.46, pCO2: 43, pO2: 41, Na: 145, K: 3.1, Cl: 104, iCa: 1.18, Hct: 46, HCT: 46, WBC: 15.8, PLT: 280, ALP: 52, ALT: 68, BUN: 42, Crea: 1.9, Glu: 156, TP: 8.1, ALB: 3.7, SAA: 22 },
        labOmitted: [],
        labNote: '전 항목 시행 / 대사성 알칼리증·저칼륨·저염소·혈액농축·신전성 고질소혈증·SAA↑',
        imaging: {
          thoracic: { vhs: '7.5v', vlas: '1.6v (RLAD 1.2v)', trachea: '5.9 mm (정상 주행 및 내경 유지)', lung: '정상 폐야', extra: '특이사항 없음' },
          abdominal: '소장 주름짐(Plication) 및 쉼표 모양 가스 음영(선형 이물 강력 의심)',
          ultrasound: '복부 초음파: 소장 내 고에코 선형 구조물 및 장관 주름짐, 소량 복수',
          echo: null
        },
        trueAsa: 3, trueEmergency: true, truePrognosis: 'Fair',
        surgeryScenario: {
          durationSec: 120, randomEventRange: [2, 3],
          events: [
            { sec: 16, type: 'hypotension', label: '개복 및 탈수성 저혈압 — MAP↓' },
            { sec: 40, type: 'vagal_brady', label: '장간막 견인 — 미주신경 서맥' },
            { sec: 64, type: 'pain_tachy', label: '장절개 및 이물 제거 — 통증성 빈맥' },
            { sec: 88, type: 'hypothermia', label: '장 봉합·복강 세척 저체온' },
            { sec: 110, type: 'hypercapnia', label: '복벽 봉합 — 자발환기 억제 교정' }
          ]
        },
        hospitalization: '3일 입원 (전해질·K⁺ 교정, 진통, 장운동 및 복막염 관찰)',
        aftercare: '퇴원 후 소화기 처방 습식 소량 분할 급여 / 항생제·진통제·위장관 보호제 + 넥카라 2주 / 실·끈 이물 환경 차단 / 구토 재발·발열·복부 팽만 시 즉시 내원'
      },
      {
        species: 'cat', difficultyTier: 'geriatric', name: '라떼', breed: '랙돌', age: '8Y 3M', weight: 5.1, sex: 'Castrated male (CM)',
        chiefComplaint: '좌측 상악 견치 파절 및 치주염 발치술',
        patientTemperament: '얌전',
        ownerClue: '무증상 HCM 의심으로 작년 심장검사 권유받았으나 아직 못 받음. 사료 6시간 금식 완료 · 물 자유급여. 평소 활력 양호.',
        history: [
          { key: 'hx_surg', label: '수술 이력', text: '1Y 중성화 수술 이력', keywords: ['수술', '마취', '이전', '이력'] },
          { key: 'hx_allergy', label: '알러지', text: '특이 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
          { key: 'hx_med', label: '기왕력 / 특이사항', text: '작년 건강검진 시 심잡음 청진 이력(정밀 심초음파 미실시), 복용약 없음', keywords: ['심장', '잡음', '병력', '약', '복용', '질환', '증상'] },
          { key: 'hx_fast', label: '금식 / 성향', text: '사료 6시간 금식 완료 · 물 자유급여 (환자 성향: 얌전)', keywords: ['금식', '밥', '물', '먹', '특이', '성향'] }
        ],
        pe: { bt: 38.4, bpSys: 142, bpDia: 88, bpMap: 106, cuff: 2, hr: 192, rr: 30, crt: 1.5, mmc: 'wet - pink', auscHeart: '흉골연 수축기 심잡음 Grade 2/6', auscLung: '정상 폐포음', auscBowel: '정상 복명음', ecg: 'NSR' },
        lab: { pH: 7.36, pCO2: 36, pO2: 42, Na: 151, K: 4.3, Cl: 120, iCa: 1.23, Hct: 38, WBC: 10.2, PLT: 270, ALP: 44, ALT: 52, BUN: 25, Crea: 1.5, Glu: 142, TP: 7.0, ALB: 3.3, proBNP: 285, SAA: 2.1 },
        labOmitted: [],
        labNote: '전 항목 시행 / proBNP 285↑ (무증상 HCM B1 의심)',
        imaging: {
          thoracic: { vhs: '8.1v (경도 심비대)', vlas: '1.9v (RLAD 1.4v)', trachea: '6.1 mm (정상 주행 및 내경 유지)', lung: '폐수종·흉수 없음', extra: '무증상 HCM B1 — 수액 과부하 및 빈맥 악화 주의' },
          abdominal: null,
          ultrasound: '심장 초음파: IVSd 6.3 mm, LVPWd 6.1 mm, LA:Ao 1.38, E peak 0.82 m/s (무증상 HCM Stage B1 확진)',
          echo: 'LA:Ao 1.38 · LV wall IVSd 6.3 / LVPWd 6.1 mm (HCM Stage B1) · E peak 0.82 m/s'
        },
        trueAsa: 3, trueEmergency: false, truePrognosis: 'Fair',
        surgeryScenario: {
          durationSec: 120, randomEventRange: [1, 3],
          events: [
            { sec: 16, type: 'hypothermia', label: '스케일링 세척수 냉각 — 체온 하강' },
            { sec: 40, type: 'pain_tachy', label: '상악 견치 발치 — 강한 통증성 빈맥 (HCM 심박출량 악화 위험)' },
            { sec: 64, type: 'hypotension', label: '마취 심화 — 혈압 저하 (수액 과부하 주의)' },
            { sec: 88, type: 'ett_kink', label: '구강 조작 중 기관튜브 압박' },
            { sec: 110, type: 'fluid_caution', label: '치은 봉합 — HCM 수액 속도 제한 유지' }
          ]
        },
        hospitalization: '1일 입원 (HCM 심폐 모니터링 및 진통 관리)',
        aftercare: '1주일간 부드러운 습식 사료 급여 / 항생제·진통제 5~7일 + 넥카라 / 안정 시 호흡수(SRR) 30회/분 초과·개구호흡·24시간 절식 시 즉시 내원'
      }
    ]
  };

  const PERSONALITIES = ['indifferent', 'optimistic', 'neutral', 'anxious', 'urgent'];

  function cloneCase(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getFixedCase(stageId) {
    const base = FIXED_CASES[stageId] || FIXED_CASES.tutorial;
    return cloneCase(base);
  }

  const RECENT_AI_KEY = 'b11_recent_ai_cases_v1';

  function loadRecentAiList() {
    try {
      const arr = JSON.parse(localStorage.getItem(RECENT_AI_KEY) || '[]');
      return Array.isArray(arr) ? arr.slice(-12) : [];
    } catch { return []; }
  }

  function saveRecentAiEntry(c) {
    if (!c || !c.name) return;
    try {
      const label = `${c.name}(${c.breed || ''}:${String(c.chiefComplaint || '').slice(0, 18)})`;
      const prev = loadRecentAiList().filter((x) => x !== label);
      prev.push(label);
      localStorage.setItem(RECENT_AI_KEY, JSON.stringify(prev.slice(-12)));
    } catch {}
  }

  function normalizeAiCase(c, sp, randPers, randLv) {
    const isCat = sp === 'cat';
    c.id = isCat ? 'practice_cat' : 'practice_dog';
    c.species = sp;
    c.weight = (Number(c.weight) > 0.3 && Number(c.weight) < 120) ? rd(Number(c.weight), 1) : (isCat ? 4.2 : 8.5);
    c.trueAsa = cl(Math.round(Number(c.trueAsa) || 2), 1, 5);
    c.trueEmergency = Boolean(c.trueEmergency) || c.trueAsa >= 5;
    if (!['Good', 'Fair', 'Guarded', 'Poor', 'Grave'].includes(c.truePrognosis)) {
      c.truePrognosis = c.trueAsa <= 2 ? 'Good' : c.trueAsa === 3 ? 'Fair' : c.trueAsa === 4 ? 'Poor' : 'Grave';
    }
    const persLow = String(c.ownerPersonality || '').toLowerCase();
    c.ownerPersonality = PERSONALITIES.includes(persLow) ? persLow : randPers;
    c.ownerLevel = (Number(c.ownerLevel) >= 1 && Number(c.ownerLevel) <= 5) ? Math.round(Number(c.ownerLevel)) : randLv;
    c.patientTemperament = c.patientTemperament || (c.trueAsa >= 4 ? '불안' : '얌전');
    c.ownerGreeting = (c.ownerGreeting && String(c.ownerGreeting).trim())
      ? String(c.ownerGreeting).trim()
      : `안녕하세요 선생님, ${c.name} 진료와 마취 전 검사 받으러 왔습니다.`;

    c.history = Array.isArray(c.history) && c.history.length ? c.history : [
      { key: 'hx_surg', label: '수술 이력', text: '이전 특이 수술 이력 없음', keywords: ['수술', '마취', '이전', '이력'] },
      { key: 'hx_allergy', label: '알러지', text: '알려진 알러지 없음', keywords: ['알러지', '과민', '부작용'] },
      { key: 'hx_med', label: '병력 / 금식', text: c.ownerClue || '금식 및 기저질환 문진 확인', keywords: ['약', '복용', '금식', '밥', '증상', '병력'] }
    ];

    c.pe = c.pe || {};
    if (!c.pe.ecg) {
      c.pe.ecg = c.trueAsa >= 5 ? 'Sinus Tachycardia + 간헐적 VPC' : c.trueAsa >= 4 ? 'Sinus Tachycardia' : 'NSR';
    }

    // 축종별 특수 마커 엄격 구분 + PreopLabEngine ↔ pocSync 100% 일치화
    c.lab = c.lab && typeof c.lab === 'object' ? c.lab : {};
    if (isCat) {
      delete c.lab.CRP; delete c.lab.cPL;
    } else {
      delete c.lab.SAA; delete c.lab.fPL;
    }
    if (c.pocSync && typeof c.pocSync === 'object') {
      const ps = c.pocSync;
      if (ps.pcv != null && c.lab.Hct == null) c.lab.Hct = Number(ps.pcv);
      if (ps.alb != null && c.lab.ALB == null) c.lab.ALB = Number(ps.alb);
      if (ps.na != null && c.lab.Na == null) c.lab.Na = Number(ps.na);
      if (ps.k != null && c.lab.K == null) c.lab.K = Number(ps.k);
      if (ps.cl != null && c.lab.Cl == null) c.lab.Cl = Number(ps.cl);
      if (ps.ica != null && c.lab.iCa == null) c.lab.iCa = Number(ps.ica);
      if (ps.glu != null && c.lab.Glu == null) c.lab.Glu = Number(ps.glu);
      if (ps.ph != null && c.lab.pH == null) c.lab.pH = Number(ps.ph);
    }
    const panel = buildLabPanel(c);
    c.pocSync = {
      pcv: rd(panel.vbgM.Hct, 1),
      alb: rd(panel.chem.ALB, 1),
      na: rd(panel.vbgM.Na, 0),
      k: rd(panel.vbgM.K, 1),
      cl: rd(panel.vbgM.Cl, 0),
      ica: rd(panel.vbgM.iCa, 2),
      glu: rd(panel.chem.Glu, 0),
      ph: rd(panel.vbgM.pH, 2),
      be: rd(panel.vbgC.BEecf, 1),
      lactate: (c.pocSync && Number.isFinite(Number(c.pocSync.lactate)))
        ? rd(Number(c.pocSync.lactate), 1)
        : rd(c.trueAsa >= 5 ? 5.2 : c.trueAsa === 4 ? 3.1 : 1.2, 1)
    };
    if (!Array.isArray(c.labOmitted)) {
      c.labOmitted = (c.trueAsa === 1 || c.trueAsa >= 5) ? ['special'] : [];
    }

    // 영상검사: 중첩 객체/배열이 오더라도 절대 [object Object]가 뜨지 않도록 문자열로 안전 평탄화
    const flatImgText = (v) => {
      if (v == null || v === '') return null;
      if (typeof v === 'string') return v.trim() || null;
      if (Array.isArray(v)) {
        const s = v.map(flatImgText).filter(Boolean).join(', ');
        return s || null;
      }
      if (typeof v === 'object') {
        const parts = Object.entries(v)
          .map(([k, val]) => {
            const txt = flatImgText(val);
            if (!txt) return '';
            return /^(findings|summary|result|text|note|description)$/i.test(k) ? txt : `${k}: ${txt}`;
          })
          .filter(Boolean);
        return parts.length ? parts.join(' · ') : null;
      }
      return String(v);
    };
    c.imaging = c.imaging && typeof c.imaging === 'object' ? c.imaging : {};
    const thRaw = c.imaging.thoracic && typeof c.imaging.thoracic === 'object' ? c.imaging.thoracic : {};
    c.imaging.thoracic = {
      vhs: flatImgText(thRaw.vhs) || (isCat ? '7.6v' : '10.0v'),
      vlas: flatImgText(thRaw.vlas) || '1.9v',
      trachea: flatImgText(thRaw.trachea) || '정상',
      lung: flatImgText(thRaw.lung) || '정상 폐야',
      extra: flatImgText(thRaw.extra) || ''
    };
    c.imaging.abdominal = flatImgText(c.imaging.abdominal);
    c.imaging.ultrasound = flatImgText(c.imaging.ultrasound);
    c.imaging.echo = flatImgText(c.imaging.echo);
    if (c.imaging.echo && (!c.imaging.ultrasound || !String(c.imaging.ultrasound).includes('심장 초음파'))) {
      c.imaging.ultrasound = c.imaging.ultrasound
        ? `${c.imaging.ultrasound} | 심장 초음파: ${c.imaging.echo}`
        : `심장 초음파: ${c.imaging.echo}`;
    }

    // 난이도별 수술 시간 및 이벤트 개수 고정 (무증상/경증: 90s·4개, 노령/중증: 120s·5개, 응급: 150s·6개)
    const tier = c.difficultyTier || (c.trueAsa >= 5 ? 'emerg' : c.trueAsa >= 3 ? (c.trueEmergency ? 'severe' : 'geriatric') : c.trueAsa === 2 ? 'mild' : 'asymp');
    const tierCfg = tier === 'emerg'
      ? { dur: 150, count: 6, rng: [2, 3] }
      : (tier === 'geriatric' || tier === 'severe')
        ? { dur: 120, count: 5, rng: tier === 'severe' ? [2, 3] : [1, 3] }
        : { dur: 90, count: 4, rng: [1, 2] };

    const sc = c.surgeryScenario && typeof c.surgeryScenario === 'object' ? c.surgeryScenario : {};
    let evs = Array.isArray(sc.events) ? sc.events.filter((e) => e && e.label).slice(0, tierCfg.count) : [];
    const fallbackEvs = [
      { type: 'incision', label: '피부 절개 및 수술 부위 접근' },
      { type: 'hypotension', label: '마취 심화 · 혈관확장성 저혈압 (MAP↓)' },
      { type: 'pain_tachy', label: '강한 수술적 통증 자극 — 빈맥 · 혈압 상승' },
      { type: 'hypothermia', label: '체강 노출 · 체온 하강 (가온 필요)' },
      { type: 'hypercapnia', label: '자발 호흡 억제 — ETCO₂ 상승 (환기 보조 필요)' },
      { type: 'vpc', label: '심근 스트레스 · 다발성 심실조기수축(VPC) 출현' }
    ];
    while (evs.length < tierCfg.count) {
      evs.push({ ...fallbackEvs[evs.length % fallbackEvs.length] });
    }
    evs = evs.map((ev, idx) => ({
      sec: Number(ev.sec) > 5 && Number(ev.sec) < tierCfg.dur - 5
        ? Math.round(Number(ev.sec))
        : Math.round(((idx + 0.7) / (tierCfg.count + 0.4)) * (tierCfg.dur - 14)) + 8,
      type: ev.type || 'hypotension',
      label: String(ev.label)
    })).sort((a, b) => a.sec - b.sec);

    c.surgeryScenario = {
      durationSec: tierCfg.dur,
      randomEventRange: Array.isArray(sc.randomEventRange) && sc.randomEventRange.length === 2 ? sc.randomEventRange : tierCfg.rng,
      events: evs
    };

    c.hospitalization = c.hospitalization || (c.trueAsa >= 5 ? '5일 이상 ICU 입원' : c.trueAsa >= 4 ? '3~4일 집중 입원' : c.trueAsa === 3 ? '2일 입원 관찰' : '당일 퇴원 또는 1일 입원');
    c.aftercare = c.aftercare || '퇴원 4~6시간 후 소량 음수·부드러운 식이 / 처방 진통제 복용 및 넥카라 10~14일 / 보온·안정 유지 / 구토·호흡곤란·창상 출혈·무기력 시 즉시 재내원';
    return c;
  }

  async function generatePracticeCase(species, recentNames = []) {
    const sp = species === 'cat' ? 'cat' : 'dog';
    const randPers = PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
    const randLv = 1 + Math.floor(Math.random() * 5);
    const mergedRecent = Array.from(new Set([...loadRecentAiList(), ...(Array.isArray(recentNames) ? recentNames : [])])).slice(-12);

    try {
      const resp = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          task: 'generate_case',
          phase: 'chapter1',
          species: sp,
          recentCases: mergedRecent
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        const c = data && data.caseData;
        if (c && c.name && c.pe && c.chiefComplaint) {
          const norm = normalizeAiCase(c, sp, randPers, randLv);
          saveRecentAiEntry(norm);
          return norm;
        }
      }
    } catch {}

    const pool = PRACTICE_FALLBACK[sp] || PRACTICE_FALLBACK.dog;
    const pick = cloneCase(pool[Math.floor(Math.random() * pool.length)]);
    return normalizeAiCase(pick, sp, randPers, randLv);
  }

  /* Strict Signalment detection: ONLY reflect facts that genuinely appeared in the owner's actual chat reply */
  function extractSpecificTokens(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[()[\],./·\-~?!:'"]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !/^(없음|있음|예정|내원|완료|관련|이상|특이|특이사항|경도|중등도|이전|최근|상태|진단|의심|수술|마취|검사|환자|정상|활력|식욕|치료|관리|복용|약물|이력|경험|증상|병원|오늘|평소|어제|아침|저녁|시간|정도)$/.test(w));
  }

  function detectDiscoveredKeys(caseObj, ownerText = '', vetQuestion = '') {
    const reply = String(ownerText || '').toLowerCase();
    const q = String(vetQuestion || '').toLowerCase();
    if (!reply.trim() || !caseObj) return [];
    const hits = [];

    // 1. Chief complaint: exact tokens OR colloquial symptom/procedure reply when vet asks about chief complaint/symptoms
    const ccTokens = extractSpecificTokens(caseObj.chiefComplaint);
    const askedCC = /주호소|어디가|어디\s*불편|어디\s*아파|왜\s*(오셨|내원)|무슨\s*(일|수술|시술|증상)|어떤\s*(일|수술|시술|증상)|내원\s*(이유|목적|하셨)|불편|아픈|아파|어떻게\s*오셨|구토|토하|삼켰|다쳐|떨어/.test(q);
    const hasColloquialCC = /(삼켰|삼켜|장난감|이물|실|끈|계속\s*토|구토|토하|중성화|거세|발치|스케일링|치아|이빨|슬개골|절뚝|다리.*아파|혹|멍울|종양|자궁|고름|배가\s*(아파|부풀|빵빵)|헛구역|추락|떨어졌|숨.*못|개구호흡|소변.*못|피가|출혈|골절|부러|결석|담낭|황달|수술하러|수술\s*받으러)/.test(reply);
    const isJustGreeting = /^(네|예)?\s*,?\s*(안녕|반갑|감사|잘\s*부탁)/.test(reply.trim()) && reply.trim().length < 36;
    if (
      ccTokens.some((tok) => reply.includes(tok)) ||
      (hasColloquialCC && !isJustGreeting) ||
      (askedCC && reply.trim().length >= 12 && !isJustGreeting && !/(모르겠|잘\s*모르|기억\s*안)/.test(reply))
    ) {
      hits.push('chiefComplaint');
    }

    // 2. History items: strict category-aware matching so generic words never cause false positives
    (caseObj.history || []).forEach((h) => {
      const k = String(h.key || '');
      let matched = false;

      if (k === 'hx_surg') {
        matched = /(수술\s*(이력|경험|받은\s*적|한\s*적|했었|없)|마취\s*(이력|경험|받은\s*적|한\s*적|처음|첫)|이전\s*(마취|수술)|과거\s*(마취|수술)|첫\s*(전신)?마취|\d+세\s*(때\s*)?중성화|중성화\s*(외|이후|만)|위고정술|미중성화)/.test(reply);
      } else if (k === 'hx_allergy') {
        matched = /(알러지|알레르기|과민|약물\s*부작용|아토피|두드러기|닭고기)/.test(reply);
      } else if (k === 'hx_fast') {
        matched = /(금식|절식|공복|미금식|사료.*(치워|끊|안\s*먹|거부|전)|밥.*(안\s*먹|못\s*먹|거부|전)|습식\s*급여|식후\s*\d|\d+시간\s*(금식|절식|전)|어젯밤부터)/.test(reply);
      } else {
        const specTokens = extractSpecificTokens(h.text);
        const hasMedPhrase = /(복용\s*(중|약|하고)|먹는\s*약|투약|기저질환|심장약|아포퀠|피모벤단|베트메딘|세민트라|이뇨제|기관지확장제|mmvd|hcm|ckd|gdv|flutd|담낭|무뇨|황달|허탈|개구호흡|후지\s*마비|유선종양|자궁축농증|선형\s*이물|비만|bcs)/.test(reply);
        matched = hasMedPhrase || specTokens.filter((tok) => reply.includes(tok)).length >= 2;
      }

      if (matched) hits.push(h.key);
    });
    return hits;
  }

  /* Offline Owner Reply: thoroughly answers EVERY part of long/multi-part questions and never volunteers unasked items */
  function buildOfflineOwnerReply(caseObj, question) {
    const q = String(question || '').trim().toLowerCase();
    const pers = caseObj.ownerPersonality || 'neutral';
    const lv = Number(caseObj.ownerLevel || 2);

    const parts = [];
    const askedCC = /주호소|어디가|어디\s*불편|왜\s*(오셨|내원)|무슨\s*(일|수술|시술|증상)|어떤\s*(일|수술|시술|증상)|내원\s*(이유|목적|하셨)|불편|아파|어떻게\s*오셨/.test(q);
    if (askedCC && caseObj.chiefComplaint) {
      parts.push(`${caseObj.chiefComplaint} 때문에 왔어요`);
    }

    (caseObj.history || []).forEach((h) => {
      const k = String(h.key || '');
      let asked = false;
      if (k === 'hx_surg') {
        asked = /수술\s*이력|마취\s*이력|이전\s*(수술|마취)|과거\s*(수술|마취)|수술.*적|마취.*적|경험|이력/.test(q);
      } else if (k === 'hx_allergy') {
        asked = /알러지|알레르기|과민|부작용/.test(q);
      } else if (k === 'hx_fast') {
        asked = /금식|절식|공복|밥|사료|먹|식사|음수|물/.test(q);
      } else {
        asked = (h.keywords || []).some((kw) => kw && kw.length >= 2 && q.includes(String(kw).toLowerCase()))
          || /약|복용|기저|질환|병력|특이|증상/.test(q);
      }
      if (asked && h.text) {
        parts.push(`${h.label}은(는) ${h.text}입니다`);
      }
    });

    let core = '';
    if (parts.length) {
      core = parts.join('. ') + '.';
    } else if (/안녕|반갑/.test(q)) {
      core = `안녕하세요 선생님, ${caseObj.name} 진료 잘 부탁드립니다. 궁금하신 점을 여쭤봐 주세요.`;
    } else {
      core = '정확히 어떤 부분을 여쭤보시는지 조금 더 구체적으로 말씀해 주시면 기억나는 대로 답해 드릴게요.';
    }

    if (lv <= 1) {
      core = core.replace(/\b(MMVD|HCM|GDV|FLUTD|FORL|MPL|CKD|IRIS|OHE|BID)\b/gi, '병원에서 들은 증상');
    }

    if (pers === 'indifferent') return `${core} 바빠서 자세히는 못 챙겼는데 알아서 잘 봐주시겠죠.`;
    if (pers === 'optimistic') return `${core} 우리 ${caseObj.name} 원래 튼튼해서 잘 이겨낼 거예요!`;
    if (pers === 'anxious') return `${core} 혹시 마취 중에 큰 문제 생기는 건 아니겠죠? 너무 걱정돼요.`;
    if (pers === 'urgent') return `${core} 선생님, 지금 상태 괜찮은 건가요? 빨리 검사하고 조치해 주세요!`;
    return `${core}`;
  }

  window.Beta11Ch1Data = {
    REF,
    buildLabPanel,
    getFixedCase,
    generatePracticeCase,
    detectDiscoveredKeys,
    buildOfflineOwnerReply
  };
})();

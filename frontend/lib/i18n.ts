export type Lang = 'ko' | 'en'

type Translations = {
  nav: {
    dashboard: string
    products: string
    backendConnected: string
  }
  stats: {
    totalProducts: string
    withRecommendations: string
    priceReductions: string
    avgRecommended: string
  }
  card: {
    current: string
    recommended: string
    active: string
    inactive: string
    refresh: string
    apply: string
  }
  form: {
    sectionTitle: string
    name: string
    sku: string
    description: string
    currentPrice: string
    baseCost: string
    minPrice: string
    maxPrice: string
    namePlaceholder: string
    skuPlaceholder: string
    descPlaceholder: string
    baseCostHint: string
    submit: string
    updateSubmit: string
    errorFallback: string
  }
  modal: {
    addTitle: string
    editTitle: string
    cancel: string
  }
  productList: {
    title: string
    addButton: string
    empty: string
    colName: string
    colPrice: string
    colMinMax: string
    colStatus: string
    colActions: string
    edit: string
    delete: string
    confirmDelete: (name: string) => string
    deleteError: string
  }
  competitor: {
    manage: (name: string) => string
    load: string
    empty: string
    active: string
    inactive: string
    recordPlaceholder: string
    record: string
    addTitle: string
    name: string
    url: string
    notesPlaceholder: string
    initialPrice: string
    submit: string
    errorFallback: string
    autoScrapeNotice: string
    manualPriceLabel: string
    scraping: string
    scrapeSuccess: (n: number) => string
  }
  dashboard: {
    title: string
    productCount: (n: number) => string
    backendError: string
    backendHint: string
    empty: string
    emptyHint: string
  }
  products: {
    title: string
    subtitle: string
    step1: string
    step2: string
    formTitle: string
    successMsg: (name: string) => string
    successHint: string
    competitorsFor: (name: string) => string
    addAnother: string
    recent: (n: number) => string
  }
  scraper: {
    scrapeBtn: string
    scrapeAll: string
    scraping: string
    success: (n: number) => string
    noResults: string
    notConfigured: string
    autoInterval: (h: number) => string
    intervalSetting: string
    intervalLabel: string
    intervalSaved: (h: number) => string
    intervalHint: string
  }
  market: {
    checkBtn: string
    title: string
    myPrice: string
    marketLowest: string
    cheaper: (diff: number) => string
    moreExpensive: (diff: number) => string
    samePrice: string
    noData: string
    storeName: string
    storePrice: string
    viewStore: string
    totalFound: (n: number) => string
  }
}

export const translations: Record<Lang, Translations> = {
  ko: {
    nav: {
      dashboard: '대시보드',
      products: '상품 관리',
      backendConnected: '백엔드 연결됨',
    },
    stats: {
      totalProducts: '전체 상품',
      withRecommendations: '추천 적용 가능',
      priceReductions: '가격 인하 가능',
      avgRecommended: '평균 추천가',
    },
    card: {
      current: '현재가',
      recommended: '추천가',
      active: '활성',
      inactive: '비활성',
      refresh: '새로고침',
      apply: '적용',
    },
    form: {
      sectionTitle: '상품 정보',
      name: '상품명',
      sku: 'SKU',
      description: '설명',
      currentPrice: '현재가 (₩)',
      baseCost: '원가 (₩)',
      minPrice: '최저가 (₩)',
      maxPrice: '최고가 (₩)',
      namePlaceholder: '예: 무선 헤드폰',
      skuPlaceholder: '예: WH-001',
      descPlaceholder: '상품 설명 (선택사항)',
      baseCostHint: '원가 기반 전략에 사용',
      submit: '상품 등록',
      updateSubmit: '저장',
      errorFallback: '상품 등록 실패',
    },
    modal: {
      addTitle: '새 상품 추가',
      editTitle: '상품 수정',
      cancel: '취소',
    },
    productList: {
      title: '상품 관리',
      addButton: '+ 상품 추가',
      empty: '등록된 상품이 없습니다.',
      colName: '상품명 / SKU',
      colPrice: '현재가',
      colMinMax: '최저 ~ 최고가',
      colStatus: '상태',
      colActions: '작업',
      edit: '수정',
      delete: '삭제',
      confirmDelete: (name) => `"${name}"을(를) 삭제하시겠습니까?`,
      deleteError: '삭제 실패',
    },
    competitor: {
      manage: (name) => `${name}의 경쟁사를 관리합니다`,
      load: '경쟁사 불러오기',
      empty: '등록된 경쟁사가 없습니다. 아래에서 추가하세요.',
      active: '활성',
      inactive: '비활성',
      recordPlaceholder: '가격 기록 (₩)',
      record: '기록',
      addTitle: '경쟁사 추가',
      name: '경쟁사명',
      url: 'URL',
      notesPlaceholder: '메모 (선택사항)',
      initialPrice: '현재 판매가 (₩)',
      submit: '경쟁사 추가',
      errorFallback: '경쟁사 추가 실패',
      autoScrapeNotice: '등록 후 네이버 쇼핑에서 가격을 자동 수집합니다',
      manualPriceLabel: '직접 가격 입력 (선택사항)',
      scraping: '가격 수집 중...',
      scrapeSuccess: (n: number) => `가격 ${n}건 수집 완료`,
    },
    dashboard: {
      title: '대시보드',
      productCount: (n) => `${n}개 상품 추적 중`,
      backendError: '백엔드에 연결할 수 없습니다',
      backendHint: 'localhost:8000에서 FastAPI 서버가 실행 중인지 확인하세요',
      empty: '상품이 없습니다',
      emptyHint: '상품 관리 페이지에서 첫 번째 상품을 등록하세요.',
    },
    products: {
      title: '상품 추가',
      subtitle: '상품을 등록하고 경쟁사 추적을 설정하세요.',
      step1: '상품 정보',
      step2: '경쟁사',
      formTitle: '상품 정보',
      successMsg: (name) => `"${name}" 등록 완료!`,
      successHint: '경쟁사를 추가하면 가격 추천이 활성화됩니다.',
      competitorsFor: (name) => `${name}의 경쟁사`,
      addAnother: '+ 다른 상품 추가',
      recent: (n) => `최근 등록 (${n})`,
    },
    scraper: {
      scrapeBtn: '가격 수집',
      scrapeAll: '전체 자동 수집',
      scraping: '수집 중...',
      success: (n) => `${n}개 가격 수집 완료`,
      noResults: '검색 결과 없음',
      notConfigured: 'API 키 미설정',
      autoInterval: (h) => `${h}시간마다 자동 수집`,
      intervalSetting: '수집 주기 설정',
      intervalLabel: '수집 간격 (시간)',
      intervalSaved: (h) => `${h}시간마다 자동 수집으로 변경됐어요`,
      intervalHint: '1~168시간 사이로 설정할 수 있어요',
    },
    market: {
      checkBtn: '시세 확인',
      title: '네이버 쇼핑 시세',
      myPrice: '내 판매가',
      marketLowest: '시장 최저가',
      cheaper: (diff) => `시장보다 ${formatKRW(diff)} 저렴`,
      moreExpensive: (diff) => `시장보다 ${formatKRW(diff)} 비쌈`,
      samePrice: '시장 최저가와 동일',
      noData: '검색 결과가 없습니다',
      storeName: '쇼핑몰',
      storePrice: '최저가',
      viewStore: '바로가기',
      totalFound: (n) => `네이버 쇼핑 ${n.toLocaleString()}개 결과 중 상위 10개`,
    },
  },

  en: {
    nav: {
      dashboard: 'Dashboard',
      products: 'Products',
      backendConnected: 'Backend connected',
    },
    stats: {
      totalProducts: 'Total Products',
      withRecommendations: 'With Recommendations',
      priceReductions: 'Price Reductions Available',
      avgRecommended: 'Avg Recommended Price',
    },
    card: {
      current: 'Current',
      recommended: 'Recommended',
      active: 'Active',
      inactive: 'Inactive',
      refresh: 'Refresh',
      apply: 'Apply',
    },
    form: {
      sectionTitle: 'Product Information',
      name: 'Product Name',
      sku: 'SKU',
      description: 'Description',
      currentPrice: 'Current Price (₩)',
      baseCost: 'Base Cost (₩)',
      minPrice: 'Min Price (₩)',
      maxPrice: 'Max Price (₩)',
      namePlaceholder: 'e.g. Wireless Headphones',
      skuPlaceholder: 'e.g. WH-001',
      descPlaceholder: 'Optional product description',
      baseCostHint: 'Used for cost-plus strategy',
      submit: 'Create Product',
      updateSubmit: 'Save Changes',
      errorFallback: 'Failed to save product',
    },
    modal: {
      addTitle: 'Add Product',
      editTitle: 'Edit Product',
      cancel: 'Cancel',
    },
    productList: {
      title: 'Products',
      addButton: '+ Add Product',
      empty: 'No products registered yet.',
      colName: 'Name / SKU',
      colPrice: 'Current Price',
      colMinMax: 'Min ~ Max',
      colStatus: 'Status',
      colActions: 'Actions',
      edit: 'Edit',
      delete: 'Delete',
      confirmDelete: (name) => `Delete "${name}"?`,
      deleteError: 'Failed to delete',
    },
    competitor: {
      manage: (name) => `Manage competitors for ${name}`,
      load: 'Load Competitors',
      empty: 'No competitors yet. Add one below.',
      active: 'Active',
      inactive: 'Inactive',
      recordPlaceholder: 'Record price (₩)',
      record: 'Record',
      addTitle: 'Add Competitor',
      name: 'Competitor Name',
      url: 'URL',
      notesPlaceholder: 'Optional notes',
      initialPrice: 'Current selling price (₩)',
      submit: 'Add Competitor',
      errorFallback: 'Failed to add competitor',
      autoScrapeNotice: 'Prices will be auto-fetched from Naver Shopping after registration',
      manualPriceLabel: 'Enter price manually (optional)',
      scraping: 'Fetching prices...',
      scrapeSuccess: (n: number) => `${n} prices collected`,
    },
    dashboard: {
      title: 'Dashboard',
      productCount: (n) => `${n} product${n !== 1 ? 's' : ''} tracked`,
      backendError: 'Could not reach backend',
      backendHint: 'Make sure the FastAPI server is running on localhost:8000',
      empty: 'No products yet',
      emptyHint: 'Add your first product in the Products page.',
    },
    products: {
      title: 'Add Product',
      subtitle: 'Create a product and optionally set up competitor tracking.',
      step1: 'Product Details',
      step2: 'Competitors',
      formTitle: 'Product Information',
      successMsg: (name) => `"${name}" created successfully!`,
      successHint: 'Now optionally add competitors to enable pricing recommendations.',
      competitorsFor: (name) => `Competitors for ${name}`,
      addAnother: '+ Add another product',
      recent: (n) => `Recently Added (${n})`,
    },
    scraper: {
      scrapeBtn: 'Fetch Prices',
      scrapeAll: 'Fetch All Prices',
      scraping: 'Fetching...',
      success: (n) => `${n} prices collected`,
      noResults: 'No results found',
      notConfigured: 'API key not set',
      autoInterval: (h) => `Auto-fetch every ${h}h`,
      intervalSetting: 'Scrape Interval',
      intervalLabel: 'Interval (hours)',
      intervalSaved: (h) => `Changed to every ${h} hour${h !== 1 ? 's' : ''}`,
      intervalHint: 'Set between 1 and 168 hours',
    },
    market: {
      checkBtn: 'Market Price',
      title: 'Naver Shopping Market Price',
      myPrice: 'My Price',
      marketLowest: 'Market Lowest',
      cheaper: (diff) => `₩${diff.toLocaleString()} cheaper than market`,
      moreExpensive: (diff) => `₩${diff.toLocaleString()} more expensive`,
      samePrice: 'Same as market lowest',
      noData: 'No results found',
      storeName: 'Store',
      storePrice: 'Price',
      viewStore: 'Visit',
      totalFound: (n) => `Top 10 of ${n.toLocaleString()} results on Naver`,
    },
  },
}

function formatKRW(amount: number): string {
  return `₩${Math.abs(amount).toLocaleString('ko-KR')}`
}

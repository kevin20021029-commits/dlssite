// Illustrative session changes transcribed from the supplied Global Pulse screenshot.
// Locations identify financial centres. Country-only labels use a representative benchmark.
var pulseIndices = [
  {id:'hsi', name:'Hang Seng Index', short:'HSI', region:'Asia Pacific', city:'Hong Kong', lon:114.17, lat:22.32, change:-0.02},
  {id:'nikkei', name:'Nikkei 225', short:'Nikkei', region:'Asia Pacific', city:'Tokyo', lon:139.77, lat:35.68, change:-0.04},
  {id:'szse', name:'Shenzhen Component Index', short:'SZSE', region:'Asia Pacific', city:'Shenzhen', lon:114.06, lat:22.54, change:0.79},
  {id:'sse', name:'Shanghai Composite Index', short:'SSE', region:'Asia Pacific', city:'Shanghai', lon:121.51, lat:31.24, change:0.15},
  {id:'csi300', name:'CSI 300 Index', short:'CSI 300', region:'Asia Pacific', city:'Shanghai / Shenzhen', lon:121.47, lat:31.23, change:0.13},
  {id:'kospi', name:'KOSPI Composite Index', short:'KOSPI', region:'Asia Pacific', city:'Seoul', lon:126.93, lat:37.52, change:-0.70},
  {id:'taiex', name:'Taiwan Weighted Index', short:'TAIEX', region:'Asia Pacific', city:'Taipei', lon:121.56, lat:25.03, change:-2.30},
  {id:'sensex', name:'BSE Sensex', short:'Sensex', region:'Asia Pacific', city:'Mumbai', lon:72.83, lat:18.93, change:0.52},
  {id:'sti', name:'Straits Times Index', short:'STI', region:'Asia Pacific', city:'Singapore', lon:103.85, lat:1.28, change:-0.84},
  {id:'asx', name:'S&P/ASX 200', short:'ASX 200', region:'Asia Pacific', city:'Sydney', lon:151.21, lat:-33.87, change:-0.50},
  {id:'tsx', name:'S&P/TSX Composite Index', short:'TSX', region:'Americas', city:'Toronto', lon:-79.38, lat:43.65, change:-0.04},
  {id:'bovespa', name:'Bovespa Index', short:'Ibovespa', region:'Americas', city:'São Paulo', lon:-46.63, lat:-23.55, change:-0.25},
  {id:'dow', name:'Dow Jones Industrial Average', short:'Dow', region:'Americas', city:'New York', lon:-74.01, lat:40.71, change:-0.77},
  {id:'nasdaq', name:'Nasdaq Composite Index', short:'Nasdaq', region:'Americas', city:'New York', lon:-73.99, lat:40.76, change:-2.37},
  {id:'sp500', name:'S&P 500 Index', short:'S&P 500', region:'Americas', city:'New York', lon:-74.01, lat:40.71, change:-1.47},
  {id:'ftse', name:'FTSE 100 Index', short:'FTSE 100', region:'Europe', city:'London', lon:-0.10, lat:51.52, change:0.46},
  {id:'dax', name:'DAX Index', short:'DAX', region:'Europe', city:'Frankfurt', lon:8.67, lat:50.12, change:0.40},
  {id:'cac', name:'CAC 40 Index', short:'CAC 40', region:'Europe', city:'Paris', lon:2.34, lat:48.87, change:-0.22}
];

// Fixed, fictional groups of stocks for the breadth example. Each stock is counted once.
// Average move is the equally weighted average daily price change for the sector.
const pulseBreadthSamples = {
  hk: {
    name:'Hong Kong',
    sectors:[
      {name:'Financials', advancing:18, declining:22, unchanged:5, average:-0.14},
      {name:'Technology', advancing:20, declining:9, unchanged:2, average:0.81},
      {name:'Property', advancing:5, declining:21, unchanged:2, average:-1.32},
      {name:'Industrials', advancing:14, declining:14, unchanged:4, average:0.06},
      {name:'Consumer', advancing:16, declining:12, unchanged:4, average:0.32},
      {name:'Utilities', advancing:13, declining:15, unchanged:4, average:-0.17}
    ]
  },
  us: {
    name:'US',
    sectors:[
      {name:'Technology', advancing:14, declining:46, unchanged:4, average:-2.06},
      {name:'Consumer discretionary', advancing:12, declining:29, unchanged:3, average:-1.16},
      {name:'Financials', advancing:17, declining:24, unchanged:4, average:-0.42},
      {name:'Industrials', advancing:26, declining:24, unchanged:4, average:-0.24},
      {name:'Energy', advancing:18, declining:16, unchanged:3, average:0.39},
      {name:'Health care', advancing:31, declining:21, unchanged:4, average:0.65}
    ]
  }
};

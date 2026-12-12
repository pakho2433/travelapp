# 旅日和｜北海道自由行

繁體中文的北海道行程規劃工具，收錄 10 個地區、36 個景點。旅客可以建立空白行程，亦可以選用五天或七天範例，再自行調整日期及景點。

## 開始使用

1. 下載並解壓，使用瀏覽器開啟 `index.html`。
2. 按「新增旅程」，填入名稱、出發日期、天數和交通方式。
3. 選擇要安排的日期，搜尋地區或活動，按景點的「＋」加入行程。
4. 點選已加入的項目來調整次序、指定時間、轉換日期或加上備註。
5. 在「我的行程」查看全程、門票估算和交通提示。可匯出 HTML、行事曆、文字，或透過列印儲存 PDF。

網站由靜態檔案組成，毋須安裝套件、建置或設定 API 金鑰。若要託管，請將包含 `index.html` 的目錄設為靜態網站根目錄，保留相對路徑。上載原始碼不會自動開啟 GitHub Pages。

## 資料與私隱

- 行程及收藏透過瀏覽器的 localStorage 保存在本機，不會提交到這個儲存庫。瀏覽器切換、清除資料或私密瀏覽可能令行程無法保留，請先匯出備份。
- 地圖圖磚使用 OpenStreetMap。外部地圖、購票及預約連結需要網絡。使用前請核對官方網站的最新日期、票價及名額。
- 車程按地區、距離及交通方式估算。自訂項目須自行預留轉乘時間。範例供規劃參考，所有時間均以日本當地時間表示。
- 景點圖片及來源可在網站底部「資料與圖片來源」查閱。圖片權利歸原權利人所有，另行公開或商業使用前請確認授權。

## 維護及測試

| 路徑 | 用途 |
| --- | --- |
| `index.html`、`style.css` | 網頁及手機版面 |
| `app.js` | 搜尋、收藏、編排行程、地圖及匯出 |
| `planner.js` | 每日時間、交通估算、提示及範例 |
| `places.js` | 景點資料、票價、官方連結及照片來源 |
| `photos/` | 36 張景點圖及 2 張封面圖 |
| `assets/`、`icons.js` | 地圖、海岸線、圖示和第三方授權 |
| `tests/planner.cjs` | 排程及資料檢查 |

如已安裝 Node.js 18 或以上版本，可在專案根目錄執行以下檢查。

```sh
node --check app.js
node --check planner.js
node tests/planner.cjs
```

地圖及圖示採用 [Leaflet](assets/leaflet-LICENSE.txt)、[Lucide](assets/lucide-LICENSE.txt)、[Data of Japan](https://github.com/dataofjapan/land) 及 [OpenStreetMap](https://www.openstreetmap.org/copyright)。

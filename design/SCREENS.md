# Screens

Every screen in the prototype, with the route it becomes in `apps/mobile`. Open the `.dc.html` file before building or changing a screen. Its markup, copy, spacing and sample numbers are the spec.

| Screen file | Title on the canvas | App | Route |
|---|---|---|---|
| `screens/SignIn.dc.html` | Ingia · PIN sign-in | Field app | `/(auth)/sign-in` |
| `screens/Main.dc.html` | Kuchuma leo · Today's plucking | Field app | `/(field)/` |
| `screens/FieldEntry.dc.html` | Weka kilo · Enter kg | Field app | `/(field)/entry/[workerId]` |
| `screens/AddWorker.dc.html` | Ongeza kibarua · Add day worker | Field app | `/(field)/workers/new` |
| `screens/SetPin.dc.html` | Weka PIN · First sign-in | Field app | `/(auth)/set-pin` |
| `screens/WeighIn.dc.html` | Kupima · Weigh-in | Field app | `/(field)/weigh-in` |
| `screens/Camera.dc.html` | Piga picha · Photo the slip | Field app | `/(field)/weigh-in/camera` |
| `screens/Store.dc.html` | Stoo · Fertilizer store | Field app | `/(field)/store` |
| `screens/StockCount.dc.html` | Hesabu stoo · Count the store | Field app | `/(field)/store/count` |
| `screens/DeliveryIn.dc.html` | Pokea mbolea · Receive delivery | Field app | `/(field)/store/delivery` |
| `screens/More.dc.html` | Zaidi · More and sync | Field app | `/(field)/more` |
| `screens/WorkLog.dc.html` | Kazi ya shamba · Work log | Field app | `/(field)/work-log` |
| `screens/AdvanceRequest.dc.html` | Omba advance · Advance request | Field app | `/(field)/advance` |
| `screens/Dashboard.dc.html` | Dashboard | Owner app | `/(owner)/` |
| `screens/Alerts.dc.html` | Alerts | Owner app | `/(owner)/alerts` |
| `screens/AdvanceApproval.dc.html` | Approve an advance | Owner app | `/(owner)/advances/[id]` |
| `screens/Payroll.dc.html` | Weekly payroll | Owner app | `/(owner)/payroll` |
| `screens/Workers.dc.html` | Workers | Owner app | `/(owner)/workers` |
| `screens/WorkerProfile.dc.html` | Worker profile | Owner app | `/(owner)/workers/[id]` |
| `screens/OwnerAddWorker.dc.html` | Add a worker (owner) | Owner app | `/(owner)/workers/new` |
| `screens/BlockDetail.dc.html` | Block detail | Owner app | `/(owner)/blocks/[id]` |
| `screens/KtdaRecon.dc.html` | Farm vs KTDA | Owner app | `/(owner)/ktda` |
| `screens/Forecast.dc.html` | Forecast | Owner app | `/(owner)/forecast` |
| `screens/PluckPlan.dc.html` | Plucking plan | Owner app | `/(owner)/plan` |
| `screens/BlocksList.dc.html` | Blocks | Owner app | `/(owner)/blocks` |
| `screens/AddBlock.dc.html` | Add a block | Owner app | `/(owner)/blocks/new` |
| `screens/Report.dc.html` | Profit and loss | Owner app | `/(owner)/reports` |
| `screens/Expenses.dc.html` | Add an expense | Owner app | `/(owner)/expenses/new` |
| `screens/Settings.dc.html` | Settings | Owner app | `/(owner)/settings` |
| `screens/RecordKg.dc.html` | Record kilos (owner) | Owner app | `/(owner)/record` |
| `screens/Bonus.dc.html` | Factory bonus by year | Owner app | `/(owner)/bonus` |
| `screens/BonusRecord.dc.html` | Record bonus paid | Owner app | `/(owner)/bonus/record` |
| `screens/UsersList.dc.html` | People and roles | Owner app | `/(owner)/settings/people` |
| `screens/AddUser.dc.html` | Add a person | Owner app | `/(owner)/settings/people/new` |
| `screens/DashboardDark.dc.html` | Today · dark theme | Dark theme | `(dark theme reference)` |
| `screens/MainDark.dc.html` | Kuchuma leo · dark theme | Dark theme | `(dark theme reference)` |
| `screens/LiveWeighIns.dc.html` | Live weigh-ins | Weighing room (later) | `/(owner)/weighing (stage 5)` |
| `screens/WeighDetail.dc.html` | Check a flagged weigh-in | Weighing room (later) | `/(owner)/weighing/[id] (stage 5)` |

Field app copy is Kiswahili only. Owner app copy is English. Sample figures in the screens (896 kg, KES 6,156, Ayub, A2 …) are placeholders for real data.

The screen files keep the paths they use on the canvas (`./support.js`, `ds/…`), so they won't open as working pages here. Read them as text: the markup and the `DCLogic` class are the spec.

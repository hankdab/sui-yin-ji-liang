# 碎银几两

一个古风治愈系的实时薪资变化页面。页面会根据每月到手工资、每日工时、单双休模式和 2026 年法定节假日安排，推算当月实际工作日，并实时显示当天累积收入、对应银克数、天气、位置和最近假期提醒。

![桌面截图](./docs/screenshots/desktop-home.png)

## 功能

- 实时打卡计薪，支持手动下班或计满每日工时自动停止
- 根据单双休、补班日、法定节假日推算本月实际工作日
- 以银价折算收入，显示克银和两数
- 定位、天气提示、时间显示
- 最近假期、假期长度、剩余天数提示
- 古风治愈系视觉风格，适合本地单页展示

## 本地运行

直接打开 `index.html` 也能看静态界面，但为了正常使用定位和外部接口，建议通过 HTTP 服务访问。

### Docker Compose

```bash
docker compose up -d --build
```

启动后访问：

```text
http://127.0.0.1:9527
```

停止服务：

```bash
docker compose down
```

### Docker

```bash
docker build -t silver-salary-dashboard .
docker run -d --name silver-salary-dashboard -p 9527:80 silver-salary-dashboard
```

## 项目结构

```text
.
├── app.js
├── assets
│   ├── favicon.svg
│   └── healing-silver-bg.png
├── compose.yaml
├── Dockerfile
├── index.html
├── nginx.conf
├── styles.css
└── docs
    ├── project-notes.md
    └── screenshots
```

## 数据说明

- 天气：Open-Meteo
- 地理反查：BigDataCloud
- 银价：`metals.live` 现货银价配合 USD/CNY 汇率折算
- 节假日：内置 2026 年中国节假日与补班日配置

节假日配置来源说明见 [docs/project-notes.md](./docs/project-notes.md)。

## 截图

![桌面页](./docs/screenshots/desktop-home.png)
![移动页](./docs/screenshots/mobile-home.png)

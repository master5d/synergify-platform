# Шрифты академии

`app/layout.tsx` подключает файлы через `next/font/local`. Проверка в `lib/fonts.test.ts` сверяет формат, подключение и лицензии.

| Файл | Источник | Подготовка | Лицензия |
| --- | --- | --- | --- |
| `Forum-Regular.woff2` | [google/fonts · Forum](https://github.com/google/fonts/tree/main/ofl/forum), `Forum-Regular.ttf` | Переупаковка в WOFF2 без удаления глифов или таблиц. В исходнике есть латиница и кириллица. Вес 400. | OFL 1.1, Reserved Font Name «Forum», `OFL-forum.txt` |
| `Geologica-wght.woff2` | [google/fonts · Geologica](https://github.com/google/fonts/tree/main/ofl/geologica), `Geologica[CRSV,SHRP,slnt,wght].ttf` | Латиница, кириллица и знаки интерфейса. Ось `wght` ограничена диапазоном 300–500. Остальные оси зафиксированы в исходных значениях по умолчанию. | OFL 1.1, `OFL-geologica.txt` |

Для пересборки используйте fontTools с Brotli. Для Forum установите `TTFont.flavor = 'woff2'` и сохраните
исходный шрифт. Для Geologica сначала примените `fontTools.subset` к диапазонам ниже с
`layout_features = ['*']`, затем ограничьте ось веса через `fontTools.varLib.instancer`
и экспортируйте WOFF2.

```text
U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0301,U+0304,U+0308,U+0329,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2000-206F,U+20AC,U+2116,U+2122,U+2190-2199,U+2212,U+2215,U+FEFF,U+FFFD
wght=300:500 CRSV=0 SHRP=0 slnt=0
```

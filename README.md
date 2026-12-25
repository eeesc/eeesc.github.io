# Osobní web s texty

[Hugo](https://gohugo.io) + [Congo](https://github.com/jpanther/congo). Čeština je hlavní jazyk, angličtina je na `/en/`.

| Co chci | Jak |
|---|---|
| Spustit web u sebe, i s koncepty | `hugo server -D --disableFastRender --noHTTPCache`, pak http://localhost:1313 |
| Prohlédnout si web na mobilu (stejná Wi-Fi) | `scripts/mobil.sh` |
| Přidat článek vydaný jinde | `python3 scripts/pridat.py URL` |
| Napsat vlastní text | `hugo new content texty/nazev-textu/index.md` |
| Přeložit do angličtiny | `python3 scripts/prelozit.py content/texty/nazev-textu` |
| Zveřejnit koncept | smazat `draft: true` |

Hlavička článku (`index.md`):

- `media`, `temata`, `podtemata`: podle nich se texty filtrují; anglické názvy jsou v `data/stitky.json`
- `pristup`: `volne`, `clenove` (jen pro předplatitele) nebo `tisk`
- text bez `media` a bez odkazu ven se bere jako původní: je nahoře a větší; ostatní jsou pod ním, menší a šedé
- `externalUrl`: titulek v seznamu vede rovnou na článek jinde
- `originalUrl`: titulek vede na stránku tady, odkaz na originál je na ní
- `jazyk: en`: článek na odkazu je anglicky (jinak se počítá s češtinou)
- `spoluautor: "se Sarou Pinheiro"`: zobrazí se vedle média
- `cislo: "#97"`: číslo časopisu, zobrazí se za názvem média
- `poznamka: "rozhovor s Julií Holter"`: krátká poznámka vedle média
- `datumText: "březen 2022"`: zobrazí se místo přesného data
- `strojovyPreklad: true`: poznámka o strojovém překladu; po důkladné redakci ji můžete smazat

Menu, projekty a sociální sítě: `config/_default/menus.cs.toml` a `menus.en.toml`. Název webu: `languages.*.toml`.

Repozitář pro bezplatné GitHub Pages musí být veřejný, takže v něm budou vidět i koncepty. Nedávejte sem placené články ani nic, co ještě nemá ven.

## Úvodní stránka a obrázek

Hlavní adresa a `/texty/` ukazují totéž: obrázek, úvodní text, filtr, původní texty, můj výběr textů odjinud a pod ním všechny texty odjinud podle data; starší se rozkliknou (počet nastavuje `recentLimit` v `config/_default/params.toml`). Šablona je `layouts/_partials/prehled.html`, úvodní text je v `content/texty/_index.md` a `_index.en.md`.

1. Nový obrázek uložte do `assets/uvodni/` (ideálně aspoň 1600 px na šířku).
2. V `data/uvodni_obrazek.yaml` přepište název souboru, popisek, popis pro nevidomé a odkaz na zdroj.

Zmenšení pro mobil a počítač udělá web sám. Starší obrázky můžete ve složce nechat.

## Výběr textů odjinud

Texty nahoře v sekci „Vyšlo jinde“ určuje `data/vyber.yaml`: názvy složek z `content/texty/` v pořadí, v jakém se mají ukázat. Zůstávají i v seznamu „Chronologicky“.

## Obrázek pod titulkem

Obrázek uložte do složky textu a do hlavičky obou jazykových verzí přidejte `feature: "soubor.jpg"`, `featureAlt:` (popis pro nevidomé) a `coverCaption:` (popisek se zdrojem). Když má text jen anglickou verzi, pojmenujte soubor `obrazek.en.jpg` (v hlavičce zůstane `obrazek.jpg`), jinak se nezobrazí.

Když chcete na české stránce originál s českým úvodem, dejte v anglickém textu za úvod značku `<!--more-->` a do `index.md` napište český úvod, `{{< original >}}` a do hlavičky `jazyk: en`. Text se pak upravuje jen v `index.en.md`.

Vlastní text, který existuje jen anglicky, se v české části ukáže sám s poznámkou „anglicky“. Jakmile přidáte `index.md`, nahradí ho česká verze.

## Efekty v původních textech

Jen pro texty, které vycházejí přímo tady, a střídmě: jeden drobný zásah na text, který vychází z jeho obsahu.

**Saturn** (`assets/js/saturn.js`): tenký obrys planety s prstenci stoupá pasáží, když čtenář scrolluje, a text ho obtéká. Pasáž (jeden delší odstavec, případně víc) se obalí takhle:

```
{{< saturn >}}
Odstavec, kterým má Saturn proplout…
{{< /saturn >}}
```

Když se značky smažou, zůstane obyčejný text. Při omezených animacích, tisku nebo vypnutém JavaScriptu se efekt nespustí. Uvnitř používejte jen odstavce, tučné písmo, kurzívu a odkazy.

Řádky rozměřuje [Pretext](https://github.com/chenglou/pretext) 1.0.0 (licence MIT), uložený v `assets/js/pretext/`.

## Počítadlo návštěv

Zveřejněný web počítá anonymně návštěvy, čtení původních textů a kliknutí na texty odjinud a na projekty (`assets/js/pocitadlo.js`, služba Abacus, bez cookies). Na webu čísla vidět nejsou, vypíše je:

```bash
python3 scripts/navstevy.py
```

U RSS se počítá, kolikrát někdo zkopíroval nebo otevřel adresu kanálu, a skript se zeptá Feedly, kolik tam má kanál odběratelů. Celkový počet odběratelů RSS zjistit nejde, ostatní čtečky ho nezveřejňují.

Když přejmenujete soubor textu, začne se počítat od nuly. Místní náhled se nepočítá.

## RSS

Ikona v menu a odkaz „Odebírat“ pod titulkem původních textů vedou na stránku Odběr (`content/odber/`). Na ní i v zápatí každé stránky jsou dva kanály: jen původní texty (`/texty/own.xml`, `/en/writing/own.xml`) a všechny texty (`/texty/index.xml`, `/en/writing/index.xml`). Plní se samy, nový text se v nich objeví po zveřejnění webu. V kanálu je vždy nejvýš 30 nejnovějších textů.

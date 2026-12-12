# usage-band

Claude Code için bir mod: mesaj kutusunun hemen üzerinde, tek bir satırda üç metrik gösterir.

```
◔ Context 23% · 230k     ◔ 5 saat 29% · 1s 10d     ◕ Haftalık 54% · 1g 11s
```

- **Context**: bu sessionın context penceresinin doluluğu ve kullanılan token sayısı.
- **5 saat**: 5 saatlik kullanım limitinin doluluğu ve sıfırlanmasına kalan süre.
- **Haftalık**: haftalık limitin doluluğu ve sıfırlanmasına kalan süre.

Masaüstü uygulamasında her metriğin başında gradyanlı, parlayan küçük bir halka gösterge vardır; dolu kısım boyunca bir kıvılcım akar. %85'i geçen metrik mercan-turuncuya döner ve parlaması hızlanır. Sistemde "hareketi azalt" açıksa animasyon durur. Terminalde halkanın yerine ◔ ◑ ◕ ● işaretleri çıkar.

Değerler tur bitmeden de, 2 saniyede bir güncellenir (bu okuma token harcamaz). Pencere daraldıkça önce ayrıntılar, sonra etiketler kısalır.

Limit satırları yalnızca Claude aboneliğiyle (Pro/Max) giriş yapıldığında ve ilk yanıttan sonra görünür.

## Kurulum

Claude Code'un terminal oturumunda:

```
/plugin install usage-band --marketplace LvntFdn/usage-band
```

`Add marketplace?` sorusuna `y` ile cevap verin, ardından kapsam olarak **user**'ı (ilk seçenek) Enter ile seçin. Mod o andan itibaren çalışır ve sonraki her sessionda kendiliğinden açılır; masaüstü uygulamasındaki sessionlarda da görünür.

Kabuktan kurmak için:

```
claude plugin install usage-band --marketplace LvntFdn/usage-band
```

Masaüstü uygulamasında `/plugin` çalışmaz: mesaj kutusunun yanındaki **+** düğmesine tıklayın, **Plugins** → **Add marketplace** ile `LvntFdn/usage-band` ekleyin, sonra **Add plugin**.

## Güncelleme

Yeni bir sürümü almak için:

```
claude plugin marketplace update usage-band
```

ardından açık sessionlarda `/reload-plugins`.

## Lisans

MIT — ayrıntılar için `LICENSE` dosyasına bakın.

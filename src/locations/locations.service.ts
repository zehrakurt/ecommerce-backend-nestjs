import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllCities() {
    return this.prisma.city.findMany({
      orderBy: { name: 'asc' },
      include: {
        districts: {
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  async getCityById(id: number) {
    return this.prisma.city.findUnique({
      where: { id },
      include: {
        districts: {
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  async getDistrictsByCity(cityId: number) {
    return this.prisma.district.findMany({
      where: { cityId },
      orderBy: { name: 'asc' },
    });
  }

  async getDistrictById(id: number) {
    return this.prisma.district.findUnique({
      where: { id },
      include: {
        city: true,
      },
    });
  }

  async seedTurkeyData() {
    // Türkiye'nin bazı önemli illeri ve ilçeleri
    const turkeyData = [
      {
        name: 'İstanbul',
        plateCode: '34',
        districts: [
          'Adalar', 'Arnavutköy', 'Ataşehir', 'Avcılar', 'Bağcılar', 'Bahçelievler',
          'Bakırköy', 'Başakşehir', 'Bayrampaşa', 'Beşiktaş', 'Beykoz', 'Beylikdüzü',
          'Beyoğlu', 'Büyükçekmece', 'Çatalca', 'Çekmeköy', 'Esenler', 'Esenyurt',
          'Eyüpsultan', 'Fatih', 'Gaziosmanpaşa', 'Güngören', 'Kadıköy', 'Kağıthane',
          'Kartal', 'Küçükçekmece', 'Maltepe', 'Pendik', 'Sancaktepe', 'Sarıyer',
          'Silivri', 'Sultanbeyli', 'Sultangazi', 'Şile', 'Şişli', 'Tuzla', 'Ümraniye',
          'Üsküdar', 'Zeytinburnu'
        ]
      },
      {
        name: 'Ankara',
        plateCode: '06',
        districts: [
          'Akyurt', 'Altındağ', 'Ayaş', 'Bala', 'Beypazarı', 'Çamlıdere', 'Çankaya',
          'Çubuk', 'Elmadağ', 'Etimesgut', 'Evren', 'Gölbaşı', 'Güdül', 'Haymana',
          'Kalecik', 'Kazan', 'Keçiören', 'Kızılcahamam', 'Mamak', 'Nallıhan',
          'Polatlı', 'Pursaklar', 'Sincan', 'Şereflikoçhisar', 'Yenimahalle'
        ]
      },
      {
        name: 'İzmir',
        plateCode: '35',
        districts: [
          'Aliağa', 'Balçova', 'Bayındır', 'Bayraklı', 'Bergama', 'Beydağ', 'Bornova',
          'Buca', 'Çeşme', 'Çiğli', 'Dikili', 'Foça', 'Gaziemir', 'Güzelbahçe',
          'Karabağlar', 'Karaburun', 'Karşıyaka', 'Kemalpaşa', 'Kınık', 'Kiraz',
          'Konak', 'Menderes', 'Menemen', 'Narlıdere', 'Ödemiş', 'Seferihisar',
          'Selçuk', 'Tire', 'Torbalı', 'Urla'
        ]
      },
      {
        name: 'Bursa',
        plateCode: '16',
        districts: [
          'Büyükorhan', 'Gemlik', 'Gürsu', 'Harmancık', 'İnegöl', 'İznik', 'Karacabey',
          'Keles', 'Kestel', 'Mudanya', 'Mustafakemalpaşa', 'Nilüfer', 'Orhaneli',
          'Orhangazi', 'Osmangazi', 'Yenişehir', 'Yıldırım'
        ]
      },
      {
        name: 'Antalya',
        plateCode: '07',
        districts: [
          'Akseki', 'Aksu', 'Alanya', 'Demre', 'Döşemealtı', 'Elmalı', 'Finike',
          'Gazipaşa', 'Gündoğmuş', 'İbradı', 'Kaş', 'Kemer', 'Kepez', 'Konyaaltı',
          'Korkuteli', 'Kumluca', 'Manavgat', 'Muratpaşa', 'Serik'
        ]
      }
    ];

    for (const cityData of turkeyData) {
      // Şehri oluştur veya bul
      const city = await this.prisma.city.upsert({
        where: { plateCode: cityData.plateCode },
        update: {},
        create: {
          name: cityData.name,
          plateCode: cityData.plateCode,
        },
      });

      // İlçeleri oluştur
      for (const districtName of cityData.districts) {
        await this.prisma.district.upsert({
          where: {
            cityId_name: {
              cityId: city.id,
              name: districtName,
            },
          },
          update: {},
          create: {
            name: districtName,
            cityId: city.id,
          },
        });
      }
    }

    return { message: 'Türkiye il/ilçe verileri başarıyla yüklendi' };
  }
}

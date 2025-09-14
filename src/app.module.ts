import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { AdminModule } from './admin/admin.module';
import { LocationsModule } from './locations/locations.module';
import { AddressesModule } from './addresses/addresses.module';
import { CartModule } from './cart/cart.module';
import { ReviewsModule } from './reviews/reviews.module';
import { OrdersModule } from './orders/orders.module';
import { BestsellersModule } from './bestsellers/bestsellers.module';
import { StatsModule } from './stats/stats.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { MessagingModule } from './messaging/messaging.module';
import { StoresModule } from './stores/stores.module';
import { ContactModule } from './contact/contact.module';
import { BlogModule } from './blog/blog.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { SlidersModule } from './sliders/sliders.module';
import { TranslationsModule } from './translations/translations.module';

@Module({
  imports: [
    UsersModule,
    PrismaModule,
    AuthModule,
    ProductsModule,
    CategoriesModule,
    AdminModule,
    LocationsModule,
    AddressesModule,
    CartModule,
    ReviewsModule,
    OrdersModule,
    BestsellersModule,
    StatsModule,
    ActivityLogModule,
    MessagingModule,
    StoresModule,
    ContactModule,
    BlogModule,
    CampaignsModule,
    SlidersModule,
    TranslationsModule,
  ],
})
export class AppModule {}


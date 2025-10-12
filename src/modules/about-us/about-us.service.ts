import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AboutUs } from './entities/about-us.entity';
import { CreateAboutUsDto } from './dto/create-about-us.dto';
import { UpdateAboutUsDto } from './dto/update-about-us.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';
import { TranslationHelperService } from 'src/common/helpers/translation-helper/translation-helper.service';
import { Translation } from '../Translations/entities/translation.entity';

@Injectable()
export class AboutUsService {
  private readonly TRANSLATABLE_FIELDS = ['about_us', 'vision', 'mission'];
  private readonly GROUP_NAME = 'about-us';
  private readonly DEFAULT_LANGUAGE = 'en';

  constructor(
    @InjectRepository(AboutUs)
    private readonly aboutUsRepository: Repository<AboutUs>,
    private readonly dataSource: DataSource,
    private readonly translationHelper: TranslationHelperService,
  ) {}

  async findById(id: number): Promise<AboutUs> {
    const aboutUs = await this.aboutUsRepository.findOneBy({ id });
    if (!aboutUs) throw new NotFoundException(Messages.ABOUT_US_NOT_FOUND);
    return aboutUs;
  }

  async create(
    createAboutUsDto: CreateAboutUsDto,
  ): Promise<{ statusCode: number; message: string; data: AboutUs }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { translations } = createAboutUsDto;
      const defaultLanguage = this.DEFAULT_LANGUAGE;
      const defaultTranslation =
        translations[defaultLanguage] || Object.values(translations)[0];

      const aboutUsEntity = queryRunner.manager.create(AboutUs, {
        about_us: defaultTranslation.about_us,
        vision: defaultTranslation.vision,
        mission: defaultTranslation.mission,
      });
      const savedAboutUs = await queryRunner.manager.save(aboutUsEntity);

      const translationsToCreate: Translation[] = [];
      for (const langCode in translations) {
        const data = translations[langCode];
        for (const field of this.TRANSLATABLE_FIELDS) {
          translationsToCreate.push(
            queryRunner.manager.create(Translation, {
              key: `${this.GROUP_NAME}_${field}_${savedAboutUs.id}`,
              group: this.GROUP_NAME,
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
              value: data[field],
              languageCode: langCode,
            }),
          );
        }
      }
      await queryRunner.manager.save(translationsToCreate);

      await queryRunner.commitTransaction();
      return formatResponse(
        HttpStatus.CREATED,
        Messages.ABOUT_US_CREATED,
        savedAboutUs,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(lang?: string) {
    const rows = await this.aboutUsRepository.find();
    if (lang) {
      await this.translationHelper.applyTranslations(
        rows,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        rows,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.ABOUT_US_RETRIEVED, rows);
  }

  async findOne(id: number, lang?: string) {
    const aboutUs = await this.aboutUsRepository.findOneBy({ id });
    if (!aboutUs)
      throw new NotFoundException(`${Messages.ABOUT_US_NOT_FOUND} id: ${id}`);

    if (lang) {
      await this.translationHelper.applyTranslations(
        [aboutUs],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        [aboutUs],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.ABOUT_US_RETRIEVED, aboutUs);
  }

  async update(
    id: number,
    updateAboutUsDto: UpdateAboutUsDto,
  ): Promise<{ statusCode: number; message: string; data: AboutUs }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. FIND THE RECORD TO BE UPDATED
      const existing = await queryRunner.manager.findOneBy(AboutUs, { id });
      if (!existing) {
        throw new NotFoundException(`${Messages.ABOUT_US_NOT_FOUND} id: ${id}`);
      }

      const { translations, ...otherData } = updateAboutUsDto;

      // 2. UPDATE MAIN TABLE
      // (If there were non-translatable fields in the DTO they would be handled here)
      queryRunner.manager.merge(AboutUs, existing, otherData);

      if (translations) {
        const defaultLanguage = 'en';
        const defaultTranslation =
          translations[defaultLanguage] || Object.values(translations)[0];

        // Update the fallback fields in the main table
        if (defaultTranslation?.about_us)
          existing.about_us = defaultTranslation.about_us;
        if (defaultTranslation?.vision)
          existing.vision = defaultTranslation.vision;
        if (defaultTranslation?.mission)
          existing.mission = defaultTranslation.mission;
      }

      await queryRunner.manager.save(existing);

      // 3. UPDATE OR INSERT TRANSLATIONS
      if (translations) {
        // Fetch existing translations in one go and map them
        const keysToFind = this.TRANSLATABLE_FIELDS.map(
          (field) => `${this.GROUP_NAME}_${field}_${id}`,
        );
        const existingTranslations = await queryRunner.manager.find(
          Translation,
          {
            where: { key: In(keysToFind) },
          },
        );
        const translationsMap = new Map<string, Translation>();
        existingTranslations.forEach((t) =>
          translationsMap.set(`${t.key}-${t.languageCode}`, t),
        );

        const translationsToSave: Translation[] = [];

        for (const langCode in translations) {
          const translationData = translations[langCode];
          for (const field of this.TRANSLATABLE_FIELDS) {
            if (translationData[field]) {
              const key = `${this.GROUP_NAME}_${field}_${id}`;
              let translationEntity = translationsMap.get(`${key}-${langCode}`);

              if (translationEntity) {
                // If a translation exists
                translationEntity.value = String(translationData[field]); // update its value
              } else {
                // If a translation does not exist, create a new one
                translationEntity = queryRunner.manager.create(Translation, {
                  // create a new one
                  key: key,
                  group: this.GROUP_NAME,
                  value: String(translationData[field]),
                  languageCode: langCode,
                });
              }
              translationsToSave.push(translationEntity);
            }
          }
        }

        if (translationsToSave.length > 0) {
          await queryRunner.manager.save(translationsToSave);
        }
      }

      await queryRunner.commitTransaction();

      // add translations to response
      const finalData = await this.findOne(id);
      return formatResponse(
        HttpStatus.OK,
        Messages.ABOUT_US_UPDATED,
        finalData.data,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Check if the record to be deleted exists
      const aboutUs = await queryRunner.manager.findOneBy(AboutUs, { id });
      if (!aboutUs) {
        throw new NotFoundException(`${Messages.ABOUT_US_NOT_FOUND} id: ${id}`);
      }

      // 2. Delete all translations related to the record
      // Create the keys of the translations to be deleted
      const keysToDelete = this.TRANSLATABLE_FIELDS.map(
        (field) => `${this.GROUP_NAME}_${field}_${id}`,
      );

      // This query deletes all translations related to the record to be deleted
      await queryRunner.manager.delete(Translation, { key: In(keysToDelete) });

      // 3. Delete the main record
      await queryRunner.manager.remove(aboutUs);

      // 4. COMMIT THE TRANSACTION
      await queryRunner.commitTransaction();

      return formatResponse(HttpStatus.OK, Messages.ABOUT_US_DELETED, null);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

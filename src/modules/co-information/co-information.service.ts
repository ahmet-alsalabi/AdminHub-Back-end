import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CoInformation } from './entities/co-information.entity';
import { CreateCoInformationDto } from './dto/create-co-information.dto';
import { UpdateCoInformationDto } from './dto/update-co-information.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';
import { TranslationHelperService } from 'src/common/helpers/translation-helper/translation-helper.service';
import { Translation } from '../Translations/entities/translation.entity';

@Injectable()
export class CoInformationService {
  private readonly TRANSLATABLE_FIELDS = ['address'];
  private readonly GROUP_NAME = 'co-information';

  constructor(
    @InjectRepository(CoInformation)
    private readonly coInformationRepository: Repository<CoInformation>,
    private readonly dataSource: DataSource,
    private readonly translationHelper: TranslationHelperService,
  ) {}

  async findById(id: number): Promise<CoInformation> {
    const row = await this.coInformationRepository.findOneBy({ id });
    if (!row) throw new NotFoundException(Messages.CO_INFORMATION_NOT_FOUND);
    return row;
  }

  async create(
    createDto: CreateCoInformationDto,
  ): Promise<{ statusCode: number; message: string; data: CoInformation }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { translations, ...otherData } = createDto;
      const defaultLanguage = 'tr-TR';
      const defaultTranslation =
        translations[defaultLanguage] || Object.values(translations)[0];

      const entity = queryRunner.manager.create(CoInformation, {
        ...otherData,
        address: defaultTranslation.address,
      });
      const saved = await queryRunner.manager.save(entity);

      const translationsToCreate: Translation[] = [];
      for (const langCode in translations) {
        const data = translations[langCode];
        translationsToCreate.push(
          queryRunner.manager.create(Translation, {
            key: `${this.GROUP_NAME}_address_${saved.id}`,
            group: this.GROUP_NAME,
            value: data.address,
            languageCode: langCode,
          }),
        );
      }
      await queryRunner.manager.save(translationsToCreate);

      await queryRunner.commitTransaction();
      return formatResponse(
        HttpStatus.CREATED,
        Messages.CO_INFORMATION_CREATED,
        saved,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(lang?: string) {
    const rows = await this.coInformationRepository.find();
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
    return formatResponse(
      HttpStatus.OK,
      Messages.CO_INFORMATION_RETRIEVED,
      rows,
    );
  }

  async findOne(id: number, lang?: string) {
    const row = await this.coInformationRepository.findOneBy({ id });
    if (!row)
      throw new NotFoundException(
        `${Messages.CO_INFORMATION_NOT_FOUND} id: ${id}`,
      );

    if (lang) {
      await this.translationHelper.applyTranslations(
        [row],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        [row],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(
      HttpStatus.OK,
      Messages.CO_INFORMATION_RETRIEVED,
      row,
    );
  }

  async update(
    id: number,
    updateDto: UpdateCoInformationDto,
  ): Promise<{ statusCode: number; message: string; data: CoInformation }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const existing = await queryRunner.manager.findOneBy(CoInformation, {
        id,
      });
      if (!existing)
        throw new NotFoundException(
          `${Messages.CO_INFORMATION_NOT_FOUND} id: ${id}`,
        );

      const { translations, ...otherData } = updateDto;
      queryRunner.manager.merge(CoInformation, existing, otherData);

      if (translations) {
        const defaultTranslation = Object.values(translations)[0];
        if (defaultTranslation?.address)
          existing.address = defaultTranslation.address;
      }
      await queryRunner.manager.save(existing);

      if (translations) {
        // Upsert logic for translations
        const key = `${this.GROUP_NAME}_address_${id}`;
        const existingTranslations = await queryRunner.manager.find(
          Translation,
          { where: { key } },
        );
        const map = new Map(
          existingTranslations.map((t) => [t.languageCode, t]),
        );

        const toSave: Translation[] = [];
        for (const langCode in translations) {
          const entity = map.get(langCode);
          if (entity) {
            entity.value = translations[langCode].address;
            toSave.push(entity);
          } else {
            toSave.push(
              queryRunner.manager.create(Translation, {
                key,
                group: this.GROUP_NAME,
                value: translations[langCode].address,
                languageCode: langCode,
              }),
            );
          }
        }
        await queryRunner.manager.save(toSave);
      }

      await queryRunner.commitTransaction();
      const finalData = await this.findOne(id);
      return formatResponse(
        HttpStatus.OK,
        Messages.CO_INFORMATION_UPDATED,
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
      const existing = await queryRunner.manager.findOneBy(CoInformation, {
        id,
      });
      if (!existing)
        throw new NotFoundException(
          `${Messages.CO_INFORMATION_NOT_FOUND} id: ${id}`,
        );

      const keyToDelete = `${this.GROUP_NAME}_address_${id}`;
      await queryRunner.manager.delete(Translation, { key: keyToDelete });
      await queryRunner.manager.remove(existing);

      await queryRunner.commitTransaction();
      return formatResponse(
        HttpStatus.OK,
        Messages.CO_INFORMATION_DELETED,
        null,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

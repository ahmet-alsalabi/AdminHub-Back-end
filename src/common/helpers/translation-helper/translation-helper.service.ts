import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Translation } from 'src/modules/Translations/entities/translation.entity';
import { In, Repository } from 'typeorm';

// This interface defines the minimum properties that any entity
// that the translation helper can work with must have.
export interface Translatable {
  id: number;
  translations: any;
}

@Injectable()
export class TranslationHelperService {
  constructor(
    @InjectRepository(Translation)
    private readonly translationRepository: Repository<Translation>,
  ) {}

  /**
   * Applies all existing translations for the given entity list.
   * @param entities - The list of entities to work on (Product[], Category[], etc.).
   * @param group - The group name to use in the translation keys ('product', 'category', etc.).
   * @param fields - The fields to translate (['name', 'description'] etc.).
   * @param languageCode - The language code to apply translations for ('tr-TR', 'en-US', etc.).
   */
  async applyTranslations<T extends Translatable>(
    entities: T[],
    group: string,
    fields: string[], // <-- YENİ PARAMETRE
    languageCode: string,
  ): Promise<void> {
    if (!entities || entities.length === 0) return;

    const keysToFetch = entities.flatMap((e) =>
      fields.map((field) => `${group}_${field}_${e.id}`),
    );

    const translations = await this.translationRepository.find({
      where: { key: In(keysToFetch), languageCode, group },
    });

    const translationsMap = new Map(translations.map((t) => [t.key, t.value]));

    for (const entity of entities) {
      for (const field of fields) {
        const key = `${group}_${field}_${entity.id}`;
        // If there is a translation, update the entity's field, otherwise keep the current value.
        if (translationsMap.has(key)) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          (entity as any)[field] = translationsMap.get(key);
        }
      }
    }
  }

  /**
   * Applies all existing translations for the given entity list.
   * @param entities - The list of entities to work on (Product[], Category[], etc.).
   * @param group - The group name to use in the translation keys ('product', 'category', etc.).
   * @param fields - The fields to translate (['name', 'description'] etc.).
   * @returns - void
   */
  async applyAllTranslations<T extends Translatable>(
    entities: T[],
    group: string,
    fields: string[],
  ): Promise<void> {
    if (!entities || entities.length === 0) return;

    const keysToFetch = entities.flatMap((e) =>
      fields.map((field) => `${group}_${field}_${e.id}`),
    );

    const allTranslations = await this.translationRepository.find({
      where: { key: In(keysToFetch), group },
    });

    const entitiesMap = new Map(entities.map((e) => [e.id, e]));
    for (const entity of entities) {
      entity.translations = {};
    }

    for (const t of allTranslations) {
      // Example key: 'about-us_vision_1'
      const keyParts = t.key.split('_');
      const id = parseInt(keyParts[keyParts.length - 1], 10);
      const type = keyParts.slice(1, -1).join('_'); // 'vision' or 'about_us'

      const entity = entitiesMap.get(id);

      if (entity) {
        if (!entity.translations[t.languageCode]) {
          entity.translations[t.languageCode] = {};
        }
        entity.translations[t.languageCode][type] = t.value;
      }
    }
  }
}

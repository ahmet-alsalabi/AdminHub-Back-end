import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Translation } from 'src/modules/Translations/entities/translation.entity';
import { In, Repository } from 'typeorm';

// This interface defines the minimum properties that any entity
// that the translation helper can work with must have.
export interface Translatable {
  id: number;
  name: string;
  description: string | null;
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
   * @param languageCode - The language code to apply translations for ('tr-TR', 'en-US', etc.).
   * @returns void
   */
  async applyTranslations<T extends Translatable>(
    entities: T[],
    group: string,
    languageCode: string,
  ): Promise<void> {
    if (!entities || entities.length === 0) return;

    const keysToFetch = entities.flatMap((e) => [
      `${group}_name_${e.id}`,
      `${group}_description_${e.id}`,
    ]);

    const translations = await this.translationRepository.find({
      where: { key: In(keysToFetch), languageCode, group },
    });

    const translationsMap = new Map(translations.map(t => [t.key, t.value]));

    for (const entity of entities) {
      entity.name = translationsMap.get(`${group}_name_${entity.id}`) || entity.name;
      entity.description =
        translationsMap.get(`${group}_description_${entity.id}`) ||
        entity.description;
    }
  }
 
  /**
   * Applies all existing translations for the given entity list.
   * @param entities - The list of entities to work on (Product[], Category[], etc.).
   * @param group - The group name to use in the translation keys ('product', 'category', etc.).
   * @returns void
   */
  async applyAllTranslations<T extends Translatable>(
    entities: T[],
    group: string,
  ): Promise<void> {
    if (!entities || entities.length === 0) return;

    const keysToFetch = entities.flatMap(e => [
      `${group}_name_${e.id}`,
      `${group}_description_${e.id}`,
    ]);

    const allTranslations = await this.translationRepository.find({
      where: { key: In(keysToFetch), group },
    });

    const entitiesMap = new Map(entities.map((e) => [e.id, e]));
    for (const entity of entities) {
      entity.translations = {};
    }

    for (const t of allTranslations) {
      const [, type, idStr] = t.key.split('_');
      const id = parseInt(idStr, 10);
      const entity = entitiesMap.get(id);

      if (entity) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        if (!entity.translations[t.languageCode]) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          entity.translations[t.languageCode] = {};
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        entity.translations[t.languageCode][type] = t.value;
      }
    }
  }
}

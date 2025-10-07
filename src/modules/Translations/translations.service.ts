
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Translation } from './entities/translation.entity';
import { CreateTranslationDto } from './dto/create-translation.dto';
import { UpdateTranslationDto } from './dto/update-translation.dto';

@Injectable()
export class TranslationsService {
  constructor(
    @InjectRepository(Translation)
    private readonly translationRepository: Repository<Translation>,
  ) { }

  async create(createTranslationDto: CreateTranslationDto): Promise<Translation> {
    const newTranslation = this.translationRepository.create(createTranslationDto);
    return this.translationRepository.save(newTranslation);
  }

  async findAll(): Promise<Translation[]> {
    return this.translationRepository.find();
  }

  async findOne(id: number): Promise<Translation> {
    const translation = await this.translationRepository.findOneBy({ id });
    if (!translation) {
      throw new NotFoundException(`Translation with ID "${id}" not found`);
    }
    return translation;
  }

  async update(id: number, updateTranslationDto: UpdateTranslationDto): Promise<Translation> {
    const translation = await this.translationRepository.preload({
      id: id,
      ...updateTranslationDto,
    });
    if (!translation) {
      throw new NotFoundException(`Translation with ID "${id}" not found`);
    }
    return this.translationRepository.save(translation);
  }

  async remove(id: number): Promise<void> {
    const result = await this.translationRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Translation with ID "${id}" not found`);
    }
  }

  // get by group
  async findByGroup(group: string): Promise<Translation[]> {
    return this.translationRepository.find({ where: { group } });
  }

  // get by languageCode
  async findByLanguageCode(languageCode: string): Promise<Translation[]> {
    return this.translationRepository.find({ where: { languageCode } });
  }

  // get by group and languageCode
  async findByGroupAndLanguageCode(
    group: string,
    languageCode: string,
  ): Promise<Translation[]> {
    return this.translationRepository.find({ where: { group, languageCode } });
  }
}
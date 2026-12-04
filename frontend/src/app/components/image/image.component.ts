import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize, timeout } from 'rxjs';
import { MessagesService } from '../../services/messages.service';
import { ThemesService } from '../../services/themes.service';

interface Theme {
  _id: string;
  theme: string;
  enabled: boolean;
}

@Component({
  selector: 'app-image',
  imports: [ReactiveFormsModule],
  templateUrl: './image.html',
  styleUrl: './image.scss'
})
export class ImageComponent implements OnInit {
  uploadForm!: FormGroup;
  selectedFile: File | null = null;
  enabledThemes: Theme[] = [];
  loadingThemes = false;
  uploading = false;
  uploaded = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private messagesService: MessagesService,
    private themesService: ThemesService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.uploadForm = this.fb.group({
      file: [null as File | null],
      themeId: ['']
    });

    this.loadingThemes = true;
    this.themesService.getEnabledThemes().pipe(
      timeout(5000),
      finalize(() => {
        this.loadingThemes = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (themes) => {
        this.enabledThemes = themes;
        if (themes.length > 0) {
          this.uploadForm.controls['themeId'].setValue(themes[0]._id);
          this.uploadForm.patchValue({ themeId: this.uploadForm.controls['themeId'].value });
        }
      },
      error: (err) => {
        console.error('Ошибка загрузки тем:', err);
      }
    });
  }

  f() {
    console.log(this.uploadForm);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.selectedFile = input.files[0];
      this.uploaded = false;
      this.error = '';
    }
  }

  upload(): void {
    if (!this.selectedFile || !this.uploadForm.controls['themeId'].value) return;

    this.uploading = true;
    this.error = '';
    this.uploaded = false;

    this.messagesService.uploadImage(this.selectedFile!, this.uploadForm.controls['themeId'].value).subscribe({
      next: () => {
        this.uploading = false;
        this.uploaded = true;
        this.selectedFile = null;
        this.uploadForm.reset({ themeId: this.uploadForm.controls['themeId'].value });
      },
      error: (err) => {
        this.uploading = false;
        this.error = 'Ошибка при загрузке изображения';
        console.error(err);
      }
    });
  }
}

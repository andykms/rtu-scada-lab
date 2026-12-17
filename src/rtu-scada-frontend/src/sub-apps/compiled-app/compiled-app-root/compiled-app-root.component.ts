import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterOutlet,
} from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperIcon } from '../../../paper-ui/icons/icon.component';
import { CompiledAppBarComponent } from '../bar/bar.component';

@Component({
  selector: 'compiled-app-root',
  templateUrl: './compiled-app-root.component.html',
  styleUrls: ['./compiled-app-root.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    PaperText,
    PaperIcon,
    CompiledAppBarComponent,
  ],
})
export class CompiledAppRootComponent extends LanguageProvider implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly state = inject(CompiledAppStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const demo = params.get('demo') === '1' || params.get('demo') === 'true';
    const projectIdRaw = params.get('projectId');
    const projectId = projectIdRaw != null ? Number(projectIdRaw) : null;
    void this.state.bootstrap({
      isDemoMode: demo || this.state.isDemoMode(),
      projectId: Number.isFinite(projectId as number) ? projectId : this.state.demoProjectId(),
    });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((qp) => {
        const isDemo = qp.get('demo') === '1' || qp.get('demo') === 'true';
        const idRaw = qp.get('projectId');
        const id = idRaw != null ? Number(idRaw) : null;
        if (isDemo || id != null) {
          this.state.setDemoMode(
            isDemo || this.state.isDemoMode(),
            Number.isFinite(id as number) ? id : this.state.demoProjectId(),
          );
        }
      });
  }

  isActive(path: string): boolean {
    const url = this.currentUrl().split('?')[0];
    return url === path || url.startsWith(`${path}/`);
  }
}

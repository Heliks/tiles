import { AppBuilder, Bundle } from '@heliks/tiles-engine';
import { UiSchedule } from '../ui-bundle';
import { BuildNavTree } from './build-nav-tree';
import { NavNode } from './nav-node';


/** Optional UI navigation. Install after UiBundle to build navigation after UI maintenance. */
export class NavBundle implements Bundle {
  public build(app: AppBuilder): void {
    app
      .component(NavNode)
      .system(BuildNavTree, UiSchedule.Compute);
  }
}

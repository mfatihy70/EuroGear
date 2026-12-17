// micro-frontend shell: only knows the header, the router and where the remotes are
import '../../components/header/header.mfe';
import { remotes } from './remotes';
import { startRouter } from './router';

import(/* @vite-ignore */ remotes.cart); // the <eg-cart-badge> in the header lives in the cart remote
startRouter();

#include "optics.h"

// A recursive, hollowed city block. At each scale discard the center
// and the six axial cells, leaving twenty smaller copies of the block.
Vec haze, ink, neon;
float clockTime, twist, power;
int levels, blocks;
struct Block { float z, c, s, stretch; };
std::vector<Block> city;

float cube(Vec p) { return std::max(std::abs(p.x),std::max(std::abs(p.y),std::abs(p.z))); }
float fold(float x) { return std::abs(x-2*std::floor(0.5f*x+0.5f)); }
float menger(Vec p) {
    float distance=cube(p)-1;
    float size=1;
    for (int i=0;i<levels;i++) {
        if (distance > 0.34f*size) break;
        float x=fold(p.x), y=fold(p.y), z=fold(p.z);
        float middle=std::max(std::min(x,y),std::min(z,std::max(x,y)));
        distance=std::max(distance,(1.f/3-middle)*size);
        p=p*3;
        size/=3;
    }
    return distance;
}

float scene(Vec p, const Block& block) {
    const float x=(p.x*block.c+p.y*block.s);
    const float y=(p.y*block.c-p.x*block.s)/block.stretch;
    return 2.4f*menger(Vec{x,y,p.z-block.z}*(1/2.4f));
}

float flare(float x) { return 1/(1+x*x); }

Vec horizon(Vec d) {
    const float radius=std::sqrt(d.x*d.x+square(d.y-0.02f));
    const float sun=0.076f+0.016f*std::sin(clockTime);
    float streak=std::exp(-std::abs(d.y)*25);
    float corona=flare((radius-sun)*16);
    Vec sky=haze*(0.27f+corona*1.5f+streak*0.42f)+ink*(1-sat(corona+streak));
    sky=sky*(0.006f+0.994f*smooth(500*(radius-sun)));
    return sky+white*(2*flare((radius-sun)*450))+haze*flare((radius-1.25f*sun)*800);
}

Vec cityscape(Vec origin, Vec direction) {
    const Vec sky=horizon(direction);
    for (const auto& block:city) {
        float travel=std::max(0.f,(block.z+2.4f-origin.z)/direction.z);
        const float far=(block.z-2.4f-origin.z)/direction.z;
        if (far<=0) continue;
        for (int i=0;i<54 && travel<far;i++) {
            const Vec point=origin+direction*travel;
            float distance=scene(point,block);
            const float eps=0.00065f+0.00023f*travel;
            if (distance>eps) {
                travel+=distance;
                continue;
            }
            const Vec x{eps,0,0},y{0,eps,0},z{0,0,eps};
            Vec normal{scene(point+x,block)-scene(point-x,block),
                scene(point+y,block)-scene(point-y,block),scene(point+z,block)-scene(point-z,block)};
            normal=normal.dot(normal)>1e-12f ? normal.unit() : Vec{0,0,1};
            const float light=sat(normal.dot(Vec{0.68f,0.73f,0.08f}));
            const float ao=sat(scene(point+normal*0.075f,block)/0.075f);
            const float access=sat((point.z-block.z+2.5f)/5);
            const float edge=std::max(0.f,1-ao);
            const float stripe=fold((point.x*block.c+point.y*block.s)*9.f);
            const float band=fold((point.y*block.c-point.x*block.s)*37.f);
            const float window=smooth((stripe-0.72f)*21)*smooth((band-0.8f)*22)*smooth((fold(point.z*31)-0.7f)*11);
            const float sweep=flare((point.z+clockTime*2.1f)*4);
            Vec facade=ink*(0.011f+0.045f*ao)+haze*((0.023f+0.16f*light)*ao*access);
            facade=facade+neon*((window*1.81f+edge*0.12f)*(0.31f+power*sweep));
            float fog=1-std::exp(-0.012f*travel*travel);
            float sun=smooth((travel-5)/10);
            return facade*(1-fog)+(haze*(0.46f*(1-sun))+sky*sun)*fog;
        }
    }
    return sky;
}

int main() {
    int width,height;
    Vec origin,forward,right,up;
    if (!(std::cin >> width >> height >> origin >> forward >> right >> up
        >> haze >> ink >> neon >> clockTime >> twist >> power >> levels >> blocks)) return 1;
    for (int i=0;i<blocks;i++) {
        float angle=twist*(0.57f*i+0.2f*clockTime*(i%2 ? 1.f : -1.f));
        city.push_back({-6.6f*i,std::cos(angle),std::sin(angle),1.5f+0.45f*std::cos(clockTime*0.76f+i)});
    }
    return renderFrame(width,height,origin,forward,right,up,cityscape);
}

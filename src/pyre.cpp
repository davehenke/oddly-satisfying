#include "optics.h"
#include <random>

// Project luminous sheets into a density buffer. Folds concentrate light
// where the surface turns edge-on, including through other transparent folds.
int width, height, mode, count;
Vec origin, forward, right, up, fire, accent, sky;
float timeSec, energy, twist, surge, collapse;
int seed;
struct Light { float hot, cool; };
using Layer = std::vector<Light>;

struct Screen { float x, y; };
Screen project(Vec p) {
    Vec r=p-origin;
    float depth=std::max(0.1f,r.dot(forward));
    return {width*(0.5f+r.dot(right)/depth), height*(0.5f-r.dot(up)/depth)};
}

void deposit(Layer& layer, Screen p, float hot, float cool) {
    if (p.x<0 || p.x>=width-1 || p.y<0 || p.y>=height-1) return;
    int x=int(p.x), y=int(p.y);
    float u=p.x-x, v=p.y-y;
    Light* pixel=&layer[y*width+x];
    auto add=[&](Light& l, float w) { l.hot+=w*hot; l.cool+=w*cool; };
    add(pixel[0],(1-u)*(1-v));
    add(pixel[1],u*(1-v));
    add(pixel[width],(1-u)*v);
    add(pixel[width+1],u*v);
}

Vec turbulence(Vec p, float age) {
    float t=timeSec*(0.72f+energy*0.42f);
    const Vec advected=p+Vec{seed*0.13f,-0.91f*t,0};
    Vec q=advected;
    float scale=1.85f;
    float amp=(0.21f+0.2f*energy+0.18f*surge)*(0.58f+age);
    for (int octave=0;octave<5;octave++) {
        Vec a=q*scale;
        Vec flow{std::sin(a.y+0.66f*t)+std::cos(a.z-0.51f*t),
            std::sin(a.z+0.72f*t)+std::cos(a.x),
            std::sin(a.x-0.43f*t)+std::cos(a.y)};
        q=q+flow*amp;
        amp*=0.43f;
        scale*=2.07f;
    }
    return p+(q-advected);
}

Vec sheet(float u, float v, int index) {
    float angle=tau*index/count;
    float phase=twist*(5.4f*v-1.18f*timeSec)+angle;
    float radius=0.36f+0.48f*v+0.22f*std::sin(9*v-timeSec+angle);
    float y=7.3f*v-3.91f;
    float spread=0.57f*u;
    if (mode==4) {
        // Two opposing jets.
        float side=index%2 ? 1.f : -1.f;
        radius=0.17f+1.3f*v*v;
        phase=angle+twist*timeSec*0.4f;
        y=side*(3.7f-4.85f*v);
    } else if (mode==5) {
        // Ejecta radiating from the ignition point.
        radius=v*(1.85f+surge);
        y=(index%2 ? 1.f : -1.f)*v*3.1f;
        phase=angle+twist*(timeSec*0.6f-1.8f*v);
    } else if (mode==6) {
        // Arcing prominences.
        phase=angle+twist*timeSec*0.28f;
        radius=(1.2f+0.45f*std::sin(angle+timeSec))*std::cos(v*tau/2);
        y=-2.55f+(4.1f+0.78f*std::cos(angle+timeSec))*std::sin(v*tau/2);
    } else if (mode==7) {
        radius=0.1f+2.3f*v*v;
        phase=angle+twist*(15*v-2*timeSec);
    } else if (mode==8) {
        phase=angle+twist*timeSec*0.25f;
        radius=1.73f*(1-v);
    }
    float c=std::cos(phase), s=std::sin(phase);
    return {radius*c-spread*s,y,radius*s+spread*c};
}

void plume(int index, Layer& layer) {
    const int rows=height, columns=width/3;
    const bool cool=index%3==1;
    std::mt19937 rng(seed+index);
    std::uniform_real_distribution<float> random(0,1);
    for (int j=0;j<rows;j++) {
        float v=(j+random(rng))/rows;
        float burn=1-smooth((v-0.38f)*1.65f);
        if (mode==6) burn=0.35f+0.65f*square(std::cos(v*tau/2));
        float pulse=0.6f+0.4f*std::sin(v*12-3*timeSec+index);
        float intensity=(0.46f+1.32f*pulse+surge)*burn*smooth(v*16)*square(1-collapse)/count;
        Screen last{};
        for (int i=0;i<=columns;i++) {
            float u=2.f*i/columns-1;
            Vec point=turbulence(sheet(u,v,index),v);
            Screen p=project(point*(1-collapse));
            if (i>0) {
                float dx=p.x-last.x, dy=p.y-last.y;
                int steps=std::clamp(int(std::max(std::abs(dx),std::abs(dy)))+1,1,18);
                float light=intensity*(1-u*u)/steps;
                for (int k=0;k<steps;k++) {
                    float f=(k+0.5f)/steps;
                    deposit(layer,{last.x+f*dx,last.y+f*dy},cool?0:light,cool?light:0);
                }
            }
            last=p;
        }
    }
}

void embers(Layer& layer) {
    std::mt19937 rng(seed);
    std::uniform_real_distribution<float> random(0,1);
    for (int i=0;i<1900;i++) {
        float age=random(rng)+timeSec*(0.14f+0.31f*random(rng));
        age-=std::floor(age);
        float a=tau*random(rng);
        float radius=0.12f+2.4f*random(rng);
        float speed=0.4f+1.6f*random(rng);
        auto position=[&](float v) {
            float theta=a+v*twist*speed*4;
            float distance=radius*(1+0.32f*surge);
            return project({distance*std::cos(theta)+0.17f*std::sin(v*13+a),
                8*v-4,distance*std::sin(theta)});
        };
        Screen p=position(age), q=position(age-0.006f*speed);
        float light=(0.25f+surge)*smooth(age*10)*smooth((1-age)*10)*std::pow(random(rng),4.f);
        for (int k=0;k<12;k++) {
            float f=k/12.f;
            deposit(layer,{p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f},light*(1-f),0);
        }
    }
}

// Diffuse a small fraction of the accumulated light into the smoke.
Layer glow(const Layer& density) {
    Layer src=density, dst(src.size());
    for (int stride=1;stride<=width/24;stride*=2) {
        for (int y=0;y<height;y++) {
            for (int x=0;x<width;x++) {
                int i=y*width+x;
                Light a=src[i-std::min(x,stride)], b=src[i+std::min(stride,width-1-x)];
                Light c=src[i-width*std::min(y,stride)], d=src[i+width*std::min(stride,height-1-y)];
                dst[i]={(a.hot+b.hot+c.hot+d.hot+4*src[i].hot)/8,
                        (a.cool+b.cool+c.cool+d.cool+4*src[i].cool)/8};
            }
        }
        src.swap(dst);
    }
    return src;
}

int main() {
    if (!(std::cin >> width >> height >> origin >> forward >> right >> up
        >> fire >> accent >> sky >> timeSec >> seed >> energy >> twist >> mode >> count >> surge
        >> collapse)) return 1;
    right=right*(1/right.dot(right));
    up=up*(1/up.dot(up));
    std::vector<Layer> layers(count, Layer(width*height));
    std::vector<std::thread> workers;
    for (int i=0;i<count;i++) workers.emplace_back(plume,i,std::ref(layers[i]));
    for (auto& worker:workers) worker.join();
    embers(layers.front());
    Layer& density=layers.front();
    for (int j=1;j<count;j++) {
        for (int i=0;i<width*height;i++) {
            density[i].hot+=layers[j][i].hot;
            density[i].cool+=layers[j][i].cool;
        }
    }
    const Layer bloom=glow(density);
    std::vector<unsigned char> pixels(width*height*4,255);
    for (int i=0;i<width*height;i++) {
        float h=density[i].hot+0.19f*bloom[i].hot;
        float c=density[i].cool+0.22f*bloom[i].cool;
        Vec color=sky+fire*h+accent*c+Vec{1,0.57f,0.09f}*(0.45f*h*h)+white*(0.19f*c*c);
        pixels[i*4]=mapColor(color.x);
        pixels[i*4+1]=mapColor(color.y);
        pixels[i*4+2]=mapColor(color.z);
    }
    return std::fwrite(pixels.data(),1,pixels.size(),stdout)==pixels.size() ? 0 : 1;
}
